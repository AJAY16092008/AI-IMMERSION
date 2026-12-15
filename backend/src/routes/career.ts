import crypto from 'crypto';
import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { db } from '../services/database.js';
import {
  GeminiApiError,
  GeminiConfigError,
  generateJsonWithGemini,
} from '../services/gemini.js';
import { recordUsage } from '../services/logger.js';
import type {
  CareerAssessmentInput,
  CareerReportData,
  CareerReportRecord,
} from '../types/index.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthenticatedRequest, res) => {
  try {
    const reports = await db.listCareerReports(req.user!.id);
    res.json({ reports });
  } catch (err) {
    console.error('[Career List]', err);
    res.status(500).json({ error: 'Failed to load career guidance reports.' });
  }
});

router.post('/analyze', async (req: AuthenticatedRequest, res) => {
  try {
    const input = req.body as Partial<CareerAssessmentInput>;
    const currentSkills = Array.isArray(input.currentSkills)
      ? input.currentSkills.map((s) => s.trim()).filter(Boolean)
      : [];
    const targetRole = (input.targetRole || '').trim();

    if (currentSkills.length === 0) {
      res.status(400).json({ error: 'Please select or enter at least one current skill.' });
      return;
    }
    if (!targetRole) {
      res.status(400).json({ error: 'Please enter your target career role.' });
      return;
    }

    const sanitizedInput: CareerAssessmentInput = {
      currentSkills,
      skillLevels: input.skillLevels ?? {},
      interests: Array.isArray(input.interests) ? input.interests : [],
      targetRole,
      semester: (input.semester || '4th Semester').trim(),
      projectsCompleted: (input.projectsCompleted || 'None specified yet').trim(),
      resumeSummary: (input.resumeSummary || 'Not provided').trim(),
    };

    const systemInstruction = `You are a transparent, educational AI Career Architect for engineering students at Rathinam Technical Campus (India).
Evaluate the student's actual stated skills and background honestly. Never guarantee placements or inflate readiness scores.
Explain WHY each recommendation fits based on their stated skills, and make skill gaps concrete and learnable.
Return ONLY valid JSON matching this exact schema:
{
  "readinessScore": 0-100,
  "transparencyNote": "string explaining how readinessScore and recommendations were derived from the student's input",
  "recommendedRoles": [
    {
      "title": "string",
      "matchPercentage": 0-100,
      "whyItFits": "string",
      "salaryRangeIndia": "string (realistic entry-level INR range)"
    }
  ],
  "skillGapAnalysis": [
    {
      "skill": "string",
      "currentLevel": "Missing | Beginner | Intermediate | Advanced",
      "requiredLevel": "Intermediate | Advanced",
      "priority": "High | Medium | Low",
      "actionStep": "string"
    }
  ],
  "learningRoadmap": [
    {
      "phase": "Phase 1: Foundation",
      "duration": "Weeks 1-4",
      "focusAreas": ["string"],
      "milestones": ["string"]
    }
  ],
  "projectSuggestions": [
    {
      "title": "string",
      "difficulty": "Beginner | Intermediate | Advanced",
      "techStack": ["string"],
      "impact": "string"
    }
  ],
  "internshipPrep": ["string (4-6 concrete internship preparation steps)"],
  "resumeImprovements": ["string (4-6 specific resume improvement suggestions)"]
}`;

    const prompt = `Student Profile:
- Name: ${req.user!.fullName}
- Department: ${req.user!.department || 'Engineering'}
- Semester/Year: ${sanitizedInput.semester}
- Target Role: ${sanitizedInput.targetRole}
- Current Skills & Self-Assessed Levels: ${sanitizedInput.currentSkills
      .map((s) => `${s} (${sanitizedInput.skillLevels[s] || 'Beginner'})`)
      .join(', ')}
- Interests: ${sanitizedInput.interests.join(', ') || 'General Tech'}
- Projects Completed: ${sanitizedInput.projectsCompleted}
- Resume / Experience Summary: ${sanitizedInput.resumeSummary}`;

    const reportData = await generateJsonWithGemini<CareerReportData>({
      systemInstruction,
      prompt,
      temperature: 0.4,
    });

    const record: CareerReportRecord = {
      id: crypto.randomUUID(),
      userId: req.user!.id,
      input: sanitizedInput,
      report: reportData,
      createdAt: new Date().toISOString(),
    };

    await db.saveCareerReport(record);
    await recordUsage(
      req.user!.id,
      req.user!.fullName,
      'career',
      `Generated career roadmap for ${sanitizedInput.targetRole}`
    );

    res.status(201).json({ careerReport: record });
  } catch (err) {
    if (err instanceof GeminiConfigError || err instanceof GeminiApiError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    console.error('[Career Analyze]', err);
    res.status(500).json({ error: 'Failed to generate career guidance report.' });
  }
});

export default router;
