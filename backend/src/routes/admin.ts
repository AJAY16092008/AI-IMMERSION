import crypto from 'crypto';
import { Router } from 'express';
import { requireAdmin, requireAuth, sanitizeUser, type AuthenticatedRequest } from '../middleware/auth.js';
import { db, getStorageMode } from '../services/database.js';
import { isGeminiConfigured, env } from '../config/env.js';
import { recordUsage } from '../services/logger.js';
import type {
  AcademicMaterialRecord,
  AnnouncementRecord,
  CampusQuizTemplate,
  QuizQuestion,
  UserRole,
} from '../types/index.js';

const router = Router();
router.use(requireAuth, requireAdmin);

router.get('/overview', async (_req, res) => {
  try {
    const [users, stats, announcements, materials, campusQuizzes] = await Promise.all([
      db.listUsers(),
      db.getAllStats(),
      db.listAnnouncements(),
      db.listMaterials(),
      db.listCampusQuizzes(),
    ]);

    const moduleBreakdown: Record<string, number> = {};
    stats.usageLogs.forEach((log) => {
      moduleBreakdown[log.module] = (moduleBreakdown[log.module] || 0) + 1;
    });

    res.json({
      systemHealth: {
        storageMode: getStorageMode(),
        geminiConfigured: isGeminiConfigured(),
        geminiModel: env.geminiModel,
      },
      counts: {
        totalUsers: users.length,
        totalStudents: users.filter((u) => u.role === 'student').length,
        totalAdmins: users.filter((u) => u.role === 'admin').length,
        totalChats: stats.totalChats,
        totalPdfs: stats.totalPdfs,
        totalQuizzes: stats.totalQuizzes,
        totalCareerReports: stats.totalCareerReports,
      },
      students: users.map(sanitizeUser),
      announcements,
      materials,
      campusQuizzes,
      usageLogs: stats.usageLogs.slice(0, 40),
      moduleUsageChart: Object.entries(moduleBreakdown).map(([module, count]) => ({
        module,
        count,
      })),
    });
  } catch (err) {
    console.error('[Admin Overview]', err);
    res.status(500).json({ error: 'Failed to load admin overview.' });
  }
});

router.patch('/students/:id/role', async (req: AuthenticatedRequest, res) => {
  try {
    const { role } = req.body as { role?: UserRole };
    if (role !== 'student' && role !== 'admin') {
      res.status(400).json({ error: 'Role must be student or admin.' });
      return;
    }
    if (req.params.id === req.user!.id && role !== 'admin') {
      res.status(400).json({ error: 'You cannot demote your own active admin account.' });
      return;
    }
    const updated = await db.updateUserRole(String(req.params.id), role);
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    await recordUsage(
      req.user!.id,
      req.user!.fullName,
      'admin',
      `Updated role for ${updated.email} to ${role}`
    );
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    console.error('[Admin Update Role]', err);
    res.status(500).json({ error: 'Failed to update user role.' });
  }
});

router.post('/announcements', async (req: AuthenticatedRequest, res) => {
  try {
    const { title, message, category = 'academic', priority = 'normal' } = req.body as {
      title?: string;
      message?: string;
      category?: AnnouncementRecord['category'];
      priority?: AnnouncementRecord['priority'];
    };

    if (!title?.trim() || !message?.trim()) {
      res.status(400).json({ error: 'Announcement title and message are required.' });
      return;
    }

    const item: AnnouncementRecord = {
      id: crypto.randomUUID(),
      title: title.trim(),
      message: message.trim(),
      category,
      priority,
      authorName: req.user!.fullName,
      createdAt: new Date().toISOString(),
    };

    await db.createAnnouncement(item);
    await recordUsage(req.user!.id, req.user!.fullName, 'admin', `Published announcement: ${item.title}`);
    res.status(201).json({ announcement: item });
  } catch (err) {
    console.error('[Admin Create Announcement]', err);
    res.status(500).json({ error: 'Failed to publish announcement.' });
  }
});

router.delete('/announcements/:id', async (req: AuthenticatedRequest, res) => {
  try {
    await db.deleteAnnouncement(String(req.params.id));
    await recordUsage(req.user!.id, req.user!.fullName, 'admin', 'Deleted announcement');
    res.json({ deleted: true });
  } catch (err) {
    console.error('[Admin Delete Announcement]', err);
    res.status(500).json({ error: 'Failed to delete announcement.' });
  }
});

router.post('/materials', async (req: AuthenticatedRequest, res) => {
  try {
    const { title, subject, semester, description, contentText } = req.body as {
      title?: string;
      subject?: string;
      semester?: string;
      description?: string;
      contentText?: string;
    };

    if (!title?.trim() || !subject?.trim() || !contentText?.trim()) {
      res.status(400).json({ error: 'Title, subject, and study content are required.' });
      return;
    }

    const item: AcademicMaterialRecord = {
      id: crypto.randomUUID(),
      title: title.trim(),
      subject: subject.trim(),
      semester: (semester || 'All Semesters').trim(),
      description: (description || '').trim(),
      contentText: contentText.trim(),
      authorName: req.user!.fullName,
      createdAt: new Date().toISOString(),
    };

    await db.createMaterial(item);
    await recordUsage(req.user!.id, req.user!.fullName, 'admin', `Published material: ${item.title}`);
    res.status(201).json({ material: item });
  } catch (err) {
    console.error('[Admin Create Material]', err);
    res.status(500).json({ error: 'Failed to publish study material.' });
  }
});

router.delete('/materials/:id', async (req: AuthenticatedRequest, res) => {
  try {
    await db.deleteMaterial(String(req.params.id));
    res.json({ deleted: true });
  } catch (err) {
    console.error('[Admin Delete Material]', err);
    res.status(500).json({ error: 'Failed to delete study material.' });
  }
});

router.post('/quizzes', async (req: AuthenticatedRequest, res) => {
  try {
    const { title, subject, difficulty = 'medium', questions } = req.body as {
      title?: string;
      subject?: string;
      difficulty?: 'easy' | 'medium' | 'hard';
      questions?: Array<{
        question: string;
        options: string[];
        correctIndex: number;
        explanation: string;
      }>;
    };

    if (!title?.trim() || !subject?.trim() || !Array.isArray(questions) || questions.length === 0) {
      res.status(400).json({ error: 'Quiz title, subject, and at least 1 question are required.' });
      return;
    }

    const formattedQuestions: QuizQuestion[] = questions.map((q) => ({
      id: crypto.randomUUID(),
      question: q.question.trim(),
      options: q.options.map((o) => o.trim()),
      correctIndex: Number(q.correctIndex) || 0,
      explanation: (q.explanation || '').trim(),
    }));

    const item: CampusQuizTemplate = {
      id: crypto.randomUUID(),
      title: title.trim(),
      subject: subject.trim(),
      difficulty,
      questions: formattedQuestions,
      authorName: req.user!.fullName,
      createdAt: new Date().toISOString(),
    };

    await db.createCampusQuiz(item);
    await recordUsage(req.user!.id, req.user!.fullName, 'admin', `Created campus quiz: ${item.title}`);
    res.status(201).json({ quizTemplate: item });
  } catch (err) {
    console.error('[Admin Create Quiz]', err);
    res.status(500).json({ error: 'Failed to create campus quiz.' });
  }
});

router.delete('/quizzes/:id', async (req: AuthenticatedRequest, res) => {
  try {
    await db.deleteCampusQuiz(String(req.params.id));
    res.json({ deleted: true });
  } catch (err) {
    console.error('[Admin Delete Quiz]', err);
    res.status(500).json({ error: 'Failed to delete campus quiz.' });
  }
});

export default router;
