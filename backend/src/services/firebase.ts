import { cert, getApps, initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { env, isFirebaseConfigured } from '../config/env.js';

let authInstance: Auth | null = null;
let firestoreInstance: Firestore | null = null;
let firebaseInitError: string | null = null;

if (isFirebaseConfigured()) {
  try {
    if (getApps().length === 0) {
      if (env.googleApplicationCredentials) {
        initializeApp({
          credential: applicationDefault(),
        });
      } else {
        initializeApp({
          credential: cert({
            projectId: env.firebaseProjectId,
            clientEmail: env.firebaseClientEmail,
            privateKey: env.firebasePrivateKey,
          }),
        });
      }
    }
    authInstance = getAuth();
    firestoreInstance = getFirestore();
  } catch (err) {
    firebaseInitError = err instanceof Error ? err.message : 'Failed to initialize Firebase Admin';
    console.error('[Firebase] Initialization error:', firebaseInitError);
  }
}

export const firebaseAuth = authInstance;
export const firestoreDb = firestoreInstance;
export const firebaseError = firebaseInitError;
