import type { NextFunction, Request, Response } from 'express';
import { verifyJwt } from '../services/authToken.js';
import { db } from '../services/database.js';
import { firebaseAuth } from '../services/firebase.js';
import type { PublicUser } from '../types/index.js';

export interface AuthenticatedRequest extends Request {
  user?: PublicUser;
}

export function sanitizeUser(user: {
  id: string;
  fullName: string;
  email: string;
  registerNumber: string;
  role: 'student' | 'admin';
  department?: string;
  year?: string;
  authProvider: 'local' | 'firebase';
  createdAt: string;
  lastLoginAt: string;
}): PublicUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    registerNumber: user.registerNumber,
    role: user.role,
    department: user.department,
    year: user.year,
    authProvider: user.authProvider,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  };
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Empty authentication token.' });
    return;
  }

  try {
    // 1. Try Firebase ID token when Firebase Admin is configured
    if (firebaseAuth) {
      try {
        const decoded = await firebaseAuth.verifyIdToken(token);
        const userRecord = await db.getUserById(decoded.uid);
        if (!userRecord) {
          res.status(401).json({
            error: 'User profile not registered in AI Campus Intelligence. Complete registration first.',
          });
          return;
        }
        req.user = sanitizeUser(userRecord);
        next();
        return;
      } catch {
        // Fall through only if local JWT is valid (for hybrid safety), otherwise reject
      }
    }

    // 2. Verify signed JWT token
    const payload = verifyJwt(token);
    if (!payload) {
      res.status(401).json({ error: 'Invalid or expired session token. Please sign in again.' });
      return;
    }

    const userRecord = await db.getUserById(payload.sub);
    if (!userRecord) {
      res.status(401).json({ error: 'User account no longer exists.' });
      return;
    }

    req.user = sanitizeUser(userRecord);
    next();
  } catch (err) {
    console.error('[Auth Middleware] Error:', err);
    res.status(401).json({ error: 'Authentication verification failed.' });
  }
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({ error: 'Forbidden: Administrator privileges required.' });
    return;
  }
  next();
}
