import crypto from 'crypto';
import { Router } from 'express';
import { env, isGeminiConfigured } from '../config/env.js';
import { requireAuth, sanitizeUser, type AuthenticatedRequest } from '../middleware/auth.js';
import { hashPassword, signJwt, verifyPassword } from '../services/authToken.js';
import { db, getStorageMode } from '../services/database.js';
import { firebaseAuth } from '../services/firebase.js';
import { recordUsage } from '../services/logger.js';
import type { UserRecord, UserRole } from '../types/index.js';

const router = Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REGNO_REGEX = /^[A-Z0-9-]{6,24}$/;

router.get('/status', (_req, res) => {
  res.json({
    ok: true,
    storageMode: getStorageMode(),
    firebaseEnabled: Boolean(firebaseAuth),
    geminiConfigured: isGeminiConfigured(),
    geminiModel: env.geminiModel,
    institution: 'Rathinam Technical Campus',
  });
});

router.post('/register', async (req, res) => {
  try {
    const {
      fullName,
      email,
      registerNumber,
      password,
      department,
      year,
      role,
      adminInviteCode,
    } = req.body as {
      fullName?: string;
      email?: string;
      registerNumber?: string;
      password?: string;
      department?: string;
      year?: string;
      role?: UserRole;
      adminInviteCode?: string;
    };

    if (!fullName || fullName.trim().length < 2) {
      res.status(400).json({ error: 'Full Name must be at least 2 characters.' });
      return;
    }

    const normalizedEmail = (email || '').trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      res.status(400).json({ error: 'Please enter a valid college email address.' });
      return;
    }

    const normalizedRegNo = (registerNumber || '').trim().toUpperCase();
    if (!REGNO_REGEX.test(normalizedRegNo)) {
      res.status(400).json({
        error: 'Register Number must be 6-24 alphanumeric characters (e.g., RTC2026BAI558).',
      });
      return;
    }

    if (!password || password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    let resolvedRole: UserRole = 'student';
    if (role === 'admin') {
      if (!adminInviteCode || adminInviteCode.trim() !== env.adminInviteCode) {
        res.status(403).json({
          error: 'Invalid Admin Invite Code. Admin accounts require campus authorization.',
        });
        return;
      }
      resolvedRole = 'admin';
    }

    const existingEmail = await db.getUserByEmail(normalizedEmail);
    if (existingEmail) {
      res.status(409).json({ error: 'An account with this college email already exists.' });
      return;
    }

    const existingReg = await db.getUserByRegisterNumber(normalizedRegNo);
    if (existingReg) {
      res.status(409).json({ error: 'This Register Number is already registered.' });
      return;
    }

    const now = new Date().toISOString();
    const user: UserRecord = {
      id: crypto.randomUUID(),
      fullName: fullName.trim(),
      email: normalizedEmail,
      registerNumber: normalizedRegNo,
      role: resolvedRole,
      department: (department || 'AI & Data Science').trim(),
      year: (year || 'II Year').trim(),
      passwordHash: hashPassword(password),
      authProvider: 'local',
      createdAt: now,
      lastLoginAt: now,
    };

    await db.createUser(user);
    await recordUsage(user.id, user.fullName, 'auth', `Registered as ${user.role}`);

    const token = signJwt({ sub: user.id, email: user.email, role: user.role });
    res.status(201).json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error('[Auth Register]', err);
    res.status(500).json({ error: 'Registration failed due to a server error.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body as { email?: string; password?: string };
    const normalizedEmail = (email || '').trim().toLowerCase();

    if (!normalizedEmail || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = await db.getUserByEmail(normalizedEmail);
    if (!user || !user.passwordHash) {
      res.status(401).json({ error: 'Invalid college email or password.' });
      return;
    }

    const valid = verifyPassword(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid college email or password.' });
      return;
    }

    const now = new Date().toISOString();
    const updated = (await db.updateUser(user.id, { lastLoginAt: now })) ?? user;
    await recordUsage(user.id, user.fullName, 'auth', 'Signed in');

    const token = signJwt({ sub: user.id, email: user.email, role: user.role });
    res.json({
      token,
      user: sanitizeUser(updated),
    });
  } catch (err) {
    console.error('[Auth Login]', err);
    res.status(500).json({ error: 'Sign in failed due to a server error.' });
  }
});

router.post('/firebase-sync', async (req, res) => {
  if (!firebaseAuth) {
    res.status(400).json({ error: 'Firebase Authentication is not configured on this server.' });
    return;
  }

  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing Firebase ID token.' });
      return;
    }

    const idToken = authHeader.slice('Bearer '.length).trim();
    const decoded = await firebaseAuth.verifyIdToken(idToken);
    const existing = await db.getUserById(decoded.uid);

    if (existing) {
      const updated =
        (await db.updateUser(existing.id, { lastLoginAt: new Date().toISOString() })) ?? existing;
      await recordUsage(existing.id, existing.fullName, 'auth', 'Firebase sign in');
      res.json({ user: sanitizeUser(updated) });
      return;
    }

    const { fullName, registerNumber, department, year, role, adminInviteCode } = req.body as {
      fullName?: string;
      registerNumber?: string;
      department?: string;
      year?: string;
      role?: UserRole;
      adminInviteCode?: string;
    };

    if (!fullName || fullName.trim().length < 2) {
      res.status(400).json({ error: 'Full Name is required to complete profile.' });
      return;
    }

    const normalizedRegNo = (registerNumber || '').trim().toUpperCase();
    if (!REGNO_REGEX.test(normalizedRegNo)) {
      res.status(400).json({
        error: 'Register Number must be 6-24 alphanumeric characters (e.g., RTC2026BAI558).',
      });
      return;
    }

    const existingReg = await db.getUserByRegisterNumber(normalizedRegNo);
    if (existingReg) {
      res.status(409).json({ error: 'This Register Number is already registered.' });
      return;
    }

    let resolvedRole: UserRole = 'student';
    if (role === 'admin') {
      if (!adminInviteCode || adminInviteCode.trim() !== env.adminInviteCode) {
        res.status(403).json({ error: 'Invalid Admin Invite Code.' });
        return;
      }
      resolvedRole = 'admin';
    }

    const now = new Date().toISOString();
    const user: UserRecord = {
      id: decoded.uid,
      fullName: fullName.trim(),
      email: (decoded.email || '').toLowerCase(),
      registerNumber: normalizedRegNo,
      role: resolvedRole,
      department: (department || 'AI & Data Science').trim(),
      year: (year || 'II Year').trim(),
      authProvider: 'firebase',
      createdAt: now,
      lastLoginAt: now,
    };

    await db.createUser(user);
    await recordUsage(user.id, user.fullName, 'auth', `Firebase registered as ${user.role}`);
    res.status(201).json({ user: sanitizeUser(user) });
  } catch (err) {
    console.error('[Auth Firebase Sync]', err);
    res.status(401).json({ error: 'Failed to verify Firebase authentication token.' });
  }
});

router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

export default router;
