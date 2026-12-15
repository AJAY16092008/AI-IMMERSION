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
import type { QuizQuestion, QuizSessionRecord } from '../types/index.js';

const router = Router();
router.use(requireAuth);

interface GeneratedQuizPayload {
  questions: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

router.get('/history', async (req: AuthenticatedRequest, res) => {
  try {
    const [attempts, campusQuizzes] = await Promise.all([
      db.listQuizzes(req.user!.id),
      db.listCampusQuizzes(),
    ]);
    res.json({ attempts, campusQuizzes });
  } catch (err) {
    console.error('[Quiz History]', err);
    res.status(500).json({ error: 'Failed to load quiz history.' });
  }
});

router.post('/generate', async (req: AuthenticatedRequest, res) => {
  try {
    const {
      subject,
      difficulty = 'medium',
      count = 5,
      pdfId,
    } = req.body as {
      subject?: string;
      difficulty?: 'easy' | 'medium' | 'hard';
      count?: number;
      pdfId?: string;
    };

    const questionCount = Math.min(Math.max(Number(count) || 5, 3), 15);
    const validDifficulty = ['easy', 'medium', 'hard'].includes(difficulty) ? difficulty : 'medium';

    let sourceType: 'subject' | 'pdf' = 'subject';
    let sourceText = '';
    let sourcePdfTitle: string | undefined;
    const cleanSubject = (subject || '').trim();

    if (pdfId) {
      const pdf = await db.getPdf(pdfId);
      if (!pdf || pdf.userId !== req.user!.id) {
        res.status(404).json({ error: 'Selected PDF document was not found.' });
        return;
      }
      sourceType = 'pdf';
      sourceText = pdf.extractedText.slice(0, 30000);
      sourcePdfTitle = pdf.title;
    }

    if (!cleanSubject && !pdfId) {
      res.status(400).json({ error: 'Please specify a subject or select an uploaded PDF.' });
      return;
    }

    const effectiveSubject = cleanSubject || sourcePdfTitle || 'Uploaded Study Material';

    const systemInstruction = `You are an expert university exam & quiz generator for Rathinam Technical Campus.
Generate exactly ${questionCount} multiple-choice questions at "${validDifficulty}" difficulty.
Return ONLY valid JSON matching this exact structure:
{
  "questions": [
    {
      "question": "string",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Clear educational explanation of why the answer is right and others are wrong."
    }
  ]
}
Every question MUST have exactly 4 distinct options and a valid correctIndex (0, 1, 2, or 3).`;

    const prompt = pdfId
      ? `Generate ${questionCount} ${validDifficulty} MCQs strictly grounded in this uploaded PDF "${sourcePdfTitle}" (Topic focus: ${effectiveSubject}):\n\n${sourceText}`
      : `Generate ${questionCount} ${validDifficulty} MCQs on the engineering/academic subject: "${effectiveSubject}". Mix conceptual understanding and applied problem-solving.`;

    const generated = await generateJsonWithGemini<GeneratedQuizPayload>({
      systemInstruction,
      prompt,
      temperature: 0.45,
    });

    if (!Array.isArray(generated.questions) || generated.questions.length === 0) {
      res.status(502).json({ error: 'AI did not generate valid quiz questions. Please retry.' });
      return;
    }

    const normalizedQuestions: QuizQuestion[] = generated.questions.slice(0, questionCount).map((q) => {
      const opts = Array.isArray(q.options) ? q.options.slice(0, 4) : [];
      while (opts.length < 4) opts.push(`Option ${opts.length + 1}`);
      const safeIdx =
        typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < 4
          ? q.correctIndex
          : 0;
      return {
        id: crypto.randomUUID(),
        question: q.question,
        options: opts,
        correctIndex: safeIdx,
        explanation: q.explanation || 'Review core principles for this topic.',
      };
    });

    const session: QuizSessionRecord = {
      id: crypto.randomUUID(),
      userId: req.user!.id,
      subject: effectiveSubject,
      difficulty: validDifficulty,
      sourceType,
      sourcePdfId: pdfId,
      sourcePdfTitle,
      questions: normalizedQuestions,
      totalQuestions: normalizedQuestions.length,
      createdAt: new Date().toISOString(),
    };

    await db.saveQuiz(session);
    await recordUsage(
      req.user!.id,
      req.user!.fullName,
      'quiz',
      `Generated ${normalizedQuestions.length}Q ${validDifficulty} quiz on ${effectiveSubject}`
    );

    res.status(201).json({ quiz: session });
  } catch (err) {
    if (err instanceof GeminiConfigError || err instanceof GeminiApiError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    console.error('[Quiz Generate]', err);
    res.status(500).json({ error: 'Failed to generate quiz.' });
  }
});

router.post('/start-campus/:templateId', async (req: AuthenticatedRequest, res) => {
  try {
    const templates = await db.listCampusQuizzes();
    const template = templates.find((t) => t.id === req.params.templateId);
    if (!template) {
      res.status(404).json({ error: 'Campus quiz template not found.' });
      return;
    }

    const session: QuizSessionRecord = {
      id: crypto.randomUUID(),
      userId: req.user!.id,
      subject: `${template.title} (${template.subject})`,
      difficulty: template.difficulty,
      sourceType: 'campus',
      questions: template.questions,
      totalQuestions: template.questions.length,
      createdAt: new Date().toISOString(),
    };

    await db.saveQuiz(session);
    res.status(201).json({ quiz: session });
  } catch (err) {
    console.error('[Quiz Start Campus]', err);
    res.status(500).json({ error: 'Failed to start campus quiz.' });
  }
});

router.post('/:id/submit', async (req: AuthenticatedRequest, res) => {
  try {
    const quiz = await db.getQuiz(String(req.params.id));
    if (!quiz || quiz.userId !== req.user!.id) {
      res.status(404).json({ error: 'Quiz session not found.' });
      return;
    }

    const { answers, timeTakenSeconds } = req.body as {
      answers?: number[];
      timeTakenSeconds?: number;
    };

    if (!Array.isArray(answers) || answers.length !== quiz.questions.length) {
      res.status(400).json({ error: 'Answers array length must match the number of questions.' });
      return;
    }

    let score = 0;
    quiz.questions.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) score += 1;
    });

    quiz.selectedAnswers = answers;
    quiz.score = score;
    quiz.percentage = Math.round((score / quiz.totalQuestions) * 100);
    quiz.timeTakenSeconds = Math.max(0, Number(timeTakenSeconds) || 0);
    quiz.completedAt = new Date().toISOString();

    await db.saveQuiz(quiz);
    await recordUsage(
      req.user!.id,
      req.user!.fullName,
      'quiz',
      `Completed quiz on ${quiz.subject}: ${score}/${quiz.totalQuestions}`
    );

    res.json({ quiz });
  } catch (err) {
    console.error('[Quiz Submit]', err);
    res.status(500).json({ error: 'Failed to submit quiz.' });
  }
});

export default router;
