import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { db } from '../services/database.js';
import { calculateAttendanceMetrics } from './attendance.js';

const router = Router();
router.use(requireAuth);

router.get('/student', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const [chats, pdfs, quizzes, attendance, careerReports, announcements, materials] =
      await Promise.all([
        db.listChats(userId),
        db.listPdfs(userId),
        db.listQuizzes(userId),
        db.listAttendance(userId),
        db.listCareerReports(userId),
        db.listAnnouncements(),
        db.listMaterials(),
      ]);

    const completedQuizzes = quizzes.filter((q) => typeof q.percentage === 'number');
    const avgQuizScore =
      completedQuizzes.length > 0
        ? Math.round(
            completedQuizzes.reduce((acc, q) => acc + (q.percentage ?? 0), 0) /
              completedQuizzes.length
          )
        : null;

    const overallAttended = attendance.reduce((acc, a) => acc + a.attendedClasses, 0);
    const overallTotal = attendance.reduce((acc, a) => acc + a.totalClasses, 0);
    const attendanceMetrics = calculateAttendanceMetrics(overallAttended, overallTotal, 75);

    const latestCareer = careerReports[0] ?? null;

    res.json({
      user: req.user,
      stats: {
        totalConversations: chats.length,
        totalMessages: chats.reduce((acc, c) => acc + c.messages.length, 0),
        uploadedPdfs: pdfs.length,
        quizzesTaken: completedQuizzes.length,
        averageQuizScore: avgQuizScore,
        attendancePercentage: overallTotal > 0 ? attendanceMetrics.percentage : null,
        attendanceStatus: attendanceMetrics.status,
        careerReadinessScore: latestCareer ? latestCareer.report.readinessScore : null,
      },
      recentChats: chats.slice(0, 5).map((c) => ({
        id: c.id,
        title: c.title,
        mode: c.mode,
        messageCount: c.messages.length,
        updatedAt: c.updatedAt,
      })),
      recentPdfs: pdfs.slice(0, 5).map(({ extractedText: _omit, ...rest }) => rest),
      quizChartData: completedQuizzes
        .slice(0, 8)
        .reverse()
        .map((q) => ({
          subject: q.subject.length > 16 ? `${q.subject.slice(0, 16)}...` : q.subject,
          score: q.percentage ?? 0,
          difficulty: q.difficulty,
        })),
      attendanceChartData: attendance.map((a) => ({
        subject: a.subjectCode || a.subjectName.slice(0, 12),
        percentage: calculateAttendanceMetrics(
          a.attendedClasses,
          a.totalClasses,
          a.targetPercentage
        ).percentage,
        target: a.targetPercentage,
      })),
      latestCareer,
      announcements: announcements.slice(0, 6),
      materials: materials.slice(0, 6),
    });
  } catch (err) {
    console.error('[Student Dashboard]', err);
    res.status(500).json({ error: 'Failed to load student dashboard.' });
  }
});

router.get('/campus-feed', async (_req, res) => {
  try {
    const [announcements, materials] = await Promise.all([
      db.listAnnouncements(),
      db.listMaterials(),
    ]);
    res.json({ announcements, materials });
  } catch (err) {
    console.error('[Campus Feed]', err);
    res.status(500).json({ error: 'Failed to load campus feed.' });
  }
});

export default router;
