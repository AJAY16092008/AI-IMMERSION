import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  port: Number(process.env.PORT || 5001),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim(),
  jwtSecret:
    (process.env.JWT_SECRET || '').trim() ||
    'rtc-ai-campus-intelligence-dev-secret-change-in-production-2026',
  firebaseProjectId: (process.env.FIREBASE_PROJECT_ID || '').trim(),
  firebaseClientEmail: (process.env.FIREBASE_CLIENT_EMAIL || '').trim(),
  firebasePrivateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim(),
  googleApplicationCredentials: (process.env.GOOGLE_APPLICATION_CREDENTIALS || '').trim(),
  adminInviteCode: (process.env.ADMIN_INVITE_CODE || 'RTC-ADMIN-2026').trim(),
};

export function isFirebaseConfigured(): boolean {
  return Boolean(
    env.googleApplicationCredentials ||
      (env.firebaseProjectId && env.firebaseClientEmail && env.firebasePrivateKey)
  );
}

export function isGeminiConfigured(): boolean {
  return Boolean(env.geminiApiKey && env.geminiApiKey !== 'your_gemini_api_key_here');
}
