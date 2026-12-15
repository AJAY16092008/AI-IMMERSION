import crypto from 'crypto';
import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { db } from '../services/database.js';
import { recordUsage } from '../services/logger.js';
import type { AttendanceSubjectRecord } from '../types/index.js';

const router = Router();
router.use(requireAuth);

export function calculateAttendanceMetrics(
  attendedClasses: number,
  totalClasses: number,
  targetPercentage: number
) {
  const safeTotal = Math.max(0, totalClasses);
  const safeAttended = Math.min(Math.max(0, attendedClasses), safeTotal);
  const target = Math.min(Math.max(targetPercentage || 75, 1), 100);

  const percentage = safeTotal > 0 ? Number(((safeAttended / safeTotal) * 100).toFixed(2)) : 0;

  let status: 'Safe' | 'Borderline' | 'Critical' | 'No Classes Logged' = 'No Classes Logged';
  if (safeTotal > 0) {
    if (percentage >= target) status = 'Safe';
    else if (percentage >= target - 10) status = 'Borderline';
    else status = 'Critical';
  }

  let classesNeeded = 0;
  if (safeTotal === 0) {
    classesNeeded = 0;
  } else if (percentage < target) {
    if (target >= 100) {
      classesNeeded = safeAttended === safeTotal ? 0 : -1; // Impossible if already missed a class
    } else {
      const targetRatio = target / 100;
      const numerator = targetRatio * safeTotal - safeAttended;
      const denominator = 1 - targetRatio;
      classesNeeded = Math.max(0, Math.ceil(numerator / denominator));
    }
  }

  let skippableClasses = 0;
  if (safeTotal > 0 && percentage >= target) {
    const targetRatio = target / 100;
    skippableClasses = Math.max(0, Math.floor(safeAttended / targetRatio - safeTotal));
  }

  return {
    percentage,
    status,
    classesNeeded,
    skippableClasses,
  };
}

router.get('/', async (req: AuthenticatedRequest, res) => {
  try {
    const records = await db.listAttendance(req.user!.id);
    const enriched = records.map((r) => ({
      ...r,
      metrics: calculateAttendanceMetrics(r.attendedClasses, r.totalClasses, r.targetPercentage),
    }));

    const overallAttended = records.reduce((acc, r) => acc + r.attendedClasses, 0);
    const overallTotal = records.reduce((acc, r) => acc + r.totalClasses, 0);
    const avgTarget =
      records.length > 0
        ? Math.round(records.reduce((acc, r) => acc + r.targetPercentage, 0) / records.length)
        : 75;

    res.json({
      records: enriched,
      summary: {
        overallAttended,
        overallTotal,
        targetPercentage: avgTarget,
        ...calculateAttendanceMetrics(overallAttended, overallTotal, avgTarget),
        disclaimer:
          'Student-entered attendance values are self-tracked estimates and are explicitly separated from verified Rathinam Technical Campus ERP institutional records.',
      },
    });
  } catch (err) {
    console.error('[Attendance List]', err);
    res.status(500).json({ error: 'Failed to load attendance tracker.' });
  }
});

router.post('/', async (req: AuthenticatedRequest, res) => {
  try {
    const {
      id,
      subjectCode,
      subjectName,
      attendedClasses,
      totalClasses,
      targetPercentage = 75,
    } = req.body as {
      id?: string;
      subjectCode?: string;
      subjectName?: string;
      attendedClasses?: number;
      totalClasses?: number;
      targetPercentage?: number;
    };

    const cleanName = (subjectName || '').trim();
    const cleanCode = (subjectCode || '').trim().toUpperCase();
    const attended = Number(attendedClasses);
    const total = Number(totalClasses);
    const target = Number(targetPercentage);

    if (!cleanName) {
      res.status(400).json({ error: 'Subject name is required.' });
      return;
    }
    if (!Number.isFinite(attended) || !Number.isFinite(total) || attended < 0 || total <= 0) {
      res.status(400).json({ error: 'Total classes must be > 0 and attended classes must be >= 0.' });
      return;
    }
    if (attended > total) {
      res.status(400).json({ error: 'Attended classes cannot exceed total classes conducted.' });
      return;
    }
    if (!Number.isFinite(target) || target < 1 || target > 100) {
      res.status(400).json({ error: 'Target percentage must be between 1 and 100.' });
      return;
    }

    if (id) {
      const existing = await db.getAttendanceById(id);
      if (!existing || existing.userId !== req.user!.id) {
        res.status(404).json({ error: 'Attendance record not found.' });
        return;
      }
    }

    const record: AttendanceSubjectRecord = {
      id: id || crypto.randomUUID(),
      userId: req.user!.id,
      subjectCode: cleanCode || 'SUBJ',
      subjectName: cleanName,
      attendedClasses: Math.floor(attended),
      totalClasses: Math.floor(total),
      targetPercentage: Math.round(target),
      dataSource: 'manual_student_entry',
      updatedAt: new Date().toISOString(),
    };

    await db.saveAttendance(record);
    await recordUsage(
      req.user!.id,
      req.user!.fullName,
      'attendance',
      `Updated manual attendance for ${record.subjectName}`
    );

    res.status(id ? 200 : 201).json({
      record: {
        ...record,
        metrics: calculateAttendanceMetrics(
          record.attendedClasses,
          record.totalClasses,
          record.targetPercentage
        ),
      },
    });
  } catch (err) {
    console.error('[Attendance Save]', err);
    res.status(500).json({ error: 'Failed to save attendance record.' });
  }
});

router.delete('/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const existing = await db.getAttendanceById(String(req.params.id));
    if (!existing || existing.userId !== req.user!.id) {
      res.status(404).json({ error: 'Attendance record not found.' });
      return;
    }
    await db.deleteAttendance(existing.id);
    res.json({ deleted: true });
  } catch (err) {
    console.error('[Attendance Delete]', err);
    res.status(500).json({ error: 'Failed to delete attendance record.' });
  }
});

export default router;
