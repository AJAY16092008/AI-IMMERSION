import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onIdTokenChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { apiRequest, getStoredToken, setStoredToken } from '../services/api';
import { firebaseClientAuth, isFirebaseClientConfigured } from '../services/firebaseClient';
import type { SystemStatus, UserProfile, UserRole } from '../types';

export interface RegisterPayload {
  fullName: string;
  email: string;
  registerNumber: string;
  password: string;
  department?: string;
  year?: string;
  role?: UserRole;
  adminInviteCode?: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  systemStatus: SystemStatus | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (payload: RegisterPayload) => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshStatus = useCallback(async () => {
    try {
      const status = await apiRequest<SystemStatus>('/auth/status');
      setSystemStatus(status);
    } catch {
      // Backend unreachable or restarting; keep null gracefully
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      await refreshStatus();

      if (isFirebaseClientConfigured && firebaseClientAuth) {
        const unsub = onIdTokenChanged(firebaseClientAuth, async (fbUser) => {
          if (!active) return;
          if (fbUser) {
            try {
              const idToken = await fbUser.getIdToken();
              setStoredToken(idToken);
              const { user: profile } = await apiRequest<{ user: UserProfile }>('/auth/me', {
                tokenOverride: idToken,
              });
              if (active) setUser(profile);
            } catch {
              if (active) setUser(null);
            }
          } else {
            const localTok = getStoredToken();
            if (!localTok) {
              if (active) setUser(null);
            }
          }
          if (active) setLoading(false);
        });
        return () => {
          active = false;
          unsub();
        };
      }

      const token = getStoredToken();
      if (token) {
        try {
          const { user: profile } = await apiRequest<{ user: UserProfile }>('/auth/me');
          if (active) setUser(profile);
        } catch {
          setStoredToken(null);
          if (active) setUser(null);
        }
      }
      if (active) setLoading(false);
      return undefined;
    }

    const cleanupPromise = bootstrap();
    return () => {
      active = false;
      void cleanupPromise;
    };
  }, [refreshStatus]);

  const login = useCallback(async (email: string, password: string): Promise<UserProfile> => {
    if (isFirebaseClientConfigured && firebaseClientAuth && systemStatus?.firebaseEnabled) {
      const cred = await signInWithEmailAndPassword(firebaseClientAuth, email.trim(), password);
      const idToken = await cred.user.getIdToken();
      setStoredToken(idToken);
      const res = await apiRequest<{ user: UserProfile }>('/auth/firebase-sync', {
        method: 'POST',
        tokenOverride: idToken,
        body: JSON.stringify({}),
      });
      setUser(res.user);
      return res.user;
    }

    const res = await apiRequest<{ token: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  }, [systemStatus?.firebaseEnabled]);

  const register = useCallback(
    async (payload: RegisterPayload): Promise<UserProfile> => {
      if (isFirebaseClientConfigured && firebaseClientAuth && systemStatus?.firebaseEnabled) {
        const cred = await createUserWithEmailAndPassword(
          firebaseClientAuth,
          payload.email.trim(),
          payload.password
        );
        const idToken = await cred.user.getIdToken();
        setStoredToken(idToken);
        const res = await apiRequest<{ user: UserProfile }>('/auth/firebase-sync', {
          method: 'POST',
          tokenOverride: idToken,
          body: JSON.stringify({
            fullName: payload.fullName,
            registerNumber: payload.registerNumber,
            department: payload.department,
            year: payload.year,
            role: payload.role,
            adminInviteCode: payload.adminInviteCode,
          }),
        });
        setUser(res.user);
        return res.user;
      }

      const res = await apiRequest<{ token: string; user: UserProfile }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setStoredToken(res.token);
      setUser(res.user);
      return res.user;
    },
    [systemStatus?.firebaseEnabled]
  );

  const logout = useCallback(async () => {
    if (firebaseClientAuth) {
      try {
        await signOut(firebaseClientAuth);
      } catch {
        // ignore
      }
    }
    setStoredToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, systemStatus, loading, login, register, logout, refreshStatus }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
