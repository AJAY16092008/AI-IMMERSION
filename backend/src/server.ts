import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env, isGeminiConfigured } from './config/env.js';
import adminRoutes from './routes/admin.js';
import assistantRoutes from './routes/assistant.js';
import attendanceRoutes from './routes/attendance.js';
import authRoutes from './routes/auth.js';
import careerRoutes from './routes/career.js';
import dashboardRoutes from './routes/dashboard.js';
import pdfRoutes from './routes/pdf.js';
import quizRoutes from './routes/quiz.js';
import { getStorageMode } from './services/database.js';

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: [env.frontendUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '4mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'online',
    service: 'AI Campus Intelligence API',
    institution: 'Rathinam Technical Campus',
    storageMode: getStorageMode(),
    geminiConfigured: isGeminiConfigured(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/assistant', assistantRoutes);
app.use('/api/pdf', pdfRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/career', careerRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[Unhandled Server Error]', err);
  const message = err instanceof Error ? err.message : 'Unexpected server error';
  res.status(500).json({ error: message });
});

app.listen(env.port, () => {
  console.log(`
  ╔══════════════════════════════════════════════════════════╗
  ║   AI CAMPUS INTELLIGENCE — RATHINAM TECHNICAL CAMPUS     ║
  ║   API Server running on http://localhost:${env.port}            ║
  ║   Storage Mode : ${getStorageMode().toUpperCase().padEnd(38)} ║
  ║   Gemini AI    : ${(isGeminiConfigured() ? 'CONFIGURED' : 'KEY REQUIRED (.env)').padEnd(38)} ║
  ╚══════════════════════════════════════════════════════════╝
  `);
});
