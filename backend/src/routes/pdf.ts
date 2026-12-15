import crypto from 'crypto';
import { Router } from 'express';
import multer from 'multer';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { db } from '../services/database.js';
import {
  GeminiApiError,
  GeminiConfigError,
  generateJsonWithGemini,
  generateWithGemini,
} from '../services/gemini.js';
import { recordUsage } from '../services/logger.js';
import { extractTextFromPdfBuffer } from '../services/pdfExtractor.js';
import type { PdfAnalysis, PdfDocumentRecord } from '../types/index.js';

const router = Router();
router.use(requireAuth);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files (.pdf) are supported.'));
    }
  },
});

async function analyzePdfTextWithGemini(title: string, text: string): Promise<PdfAnalysis> {
  const truncated = text.slice(0, 36000);
  const systemInstruction = `You are an academic PDF Intelligence engine for Rathinam Technical Campus students.
Analyze the provided study document text and return ONLY valid JSON matching this exact schema:
{
  "summary": "string (comprehensive yet clear 2-3 paragraph summary)",
  "chapterHighlights": ["string (4-6 key chapter/section highlights)"],
  "importantConcepts": ["string (5-8 core concepts explained concisely)"],
  "shortNotes": ["string (5-8 bullet-style crisp exam revision notes)"],
  "definitions": [{"term": "string", "definition": "string"}],
  "revisionQuestions": ["string (5-7 likely exam/viva revision questions)"]
}
Base every point strictly on the document text.`;

  return generateJsonWithGemini<PdfAnalysis>({
    systemInstruction,
    prompt: `Document Title: ${title}\n\nExtracted PDF Content:\n${truncated}`,
    temperature: 0.3,
  });
}

router.get('/', async (req: AuthenticatedRequest, res) => {
  try {
    const docs = await db.listPdfs(req.user!.id);
    const lightweight = docs.map(({ extractedText: _omit, ...rest }) => rest);
    res.json({ documents: lightweight });
  } catch (err) {
    console.error('[PDF List]', err);
    res.status(500).json({ error: 'Failed to load PDF documents.' });
  }
});

router.get('/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const doc = await db.getPdf(String(req.params.id));
    if (!doc || doc.userId !== req.user!.id) {
      res.status(404).json({ error: 'PDF document not found.' });
      return;
    }
    res.json({ document: doc });
  } catch (err) {
    console.error('[PDF Get]', err);
    res.status(500).json({ error: 'Failed to load PDF document.' });
  }
});

router.post('/upload', upload.single('file'), async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'Please select a PDF file to upload.' });
      return;
    }

    const customTitle = (req.body?.title as string | undefined)?.trim();
    const extracted = await extractTextFromPdfBuffer(req.file.buffer);

    if (!extracted.text || extracted.text.length < 20) {
      res.status(400).json({
        error:
          'Could not extract readable text from this PDF. Scanned image-only PDFs without selectable text are not supported yet.',
      });
      return;
    }

    const docTitle = customTitle || req.file.originalname.replace(/\.pdf$/i, '');
    let analysis: PdfAnalysis | undefined;
    let aiAnalyzed = false;
    let aiError: string | undefined;

    try {
      analysis = await analyzePdfTextWithGemini(docTitle, extracted.text);
      aiAnalyzed = true;
    } catch (err) {
      if (err instanceof GeminiConfigError || err instanceof GeminiApiError) {
        aiError = err.message;
      } else {
        aiError = 'AI analysis failed, but PDF text extraction succeeded.';
      }
    }

    const record: PdfDocumentRecord = {
      id: crypto.randomUUID(),
      userId: req.user!.id,
      title: docTitle,
      fileName: req.file.originalname,
      fileSize: req.file.size,
      pageCount: extracted.pageCount,
      extractedText: extracted.text,
      textPreview: extracted.preview,
      aiAnalyzed,
      aiError,
      analysis,
      qaHistory: [],
      createdAt: new Date().toISOString(),
    };

    await db.savePdf(record);
    await recordUsage(req.user!.id, req.user!.fullName, 'pdf', `Uploaded PDF: ${docTitle}`);

    const { extractedText: _omit, ...lightweight } = record;
    res.status(201).json({
      document: lightweight,
      aiWarning: aiError,
    });
  } catch (err) {
    console.error('[PDF Upload]', err);
    const msg = err instanceof Error ? err.message : 'PDF upload failed.';
    res.status(400).json({ error: msg });
  }
});

router.post('/:id/analyze', async (req: AuthenticatedRequest, res) => {
  try {
    const doc = await db.getPdf(String(req.params.id));
    if (!doc || doc.userId !== req.user!.id) {
      res.status(404).json({ error: 'PDF document not found.' });
      return;
    }

    const analysis = await analyzePdfTextWithGemini(doc.title, doc.extractedText);
    doc.analysis = analysis;
    doc.aiAnalyzed = true;
    doc.aiError = undefined;
    await db.savePdf(doc);
    await recordUsage(req.user!.id, req.user!.fullName, 'pdf', `Analyzed PDF: ${doc.title}`);

    const { extractedText: _omit, ...lightweight } = doc;
    res.json({ document: lightweight });
  } catch (err) {
    if (err instanceof GeminiConfigError || err instanceof GeminiApiError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    console.error('[PDF Re-analyze]', err);
    res.status(500).json({ error: 'Failed to analyze PDF with AI.' });
  }
});

router.post('/:id/ask', async (req: AuthenticatedRequest, res) => {
  try {
    const doc = await db.getPdf(String(req.params.id));
    if (!doc || doc.userId !== req.user!.id) {
      res.status(404).json({ error: 'PDF document not found.' });
      return;
    }

    const question = ((req.body as { question?: string }).question || '').trim();
    if (!question) {
      res.status(400).json({ error: 'Please enter a question about this PDF.' });
      return;
    }

    const answer = await generateWithGemini({
      systemInstruction: `You are an AI Study Assistant answering questions strictly from the student's uploaded PDF document "${doc.title}".
If the answer is not covered in the document excerpt, clearly say so and explain what is in the document instead. Use clean formatting and cite page numbers like [Page X] when visible.`,
      prompt: `Document Excerpt:\n${doc.extractedText.slice(0, 36000)}\n\nStudent Question: ${question}`,
      temperature: 0.3,
    });

    const qaItem = {
      id: crypto.randomUUID(),
      question,
      answer,
      timestamp: new Date().toISOString(),
    };
    doc.qaHistory.push(qaItem);
    await db.savePdf(doc);
    await recordUsage(req.user!.id, req.user!.fullName, 'pdf', `Q&A on ${doc.title}`);

    res.json({ qa: qaItem });
  } catch (err) {
    if (err instanceof GeminiConfigError || err instanceof GeminiApiError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    console.error('[PDF Ask]', err);
    res.status(500).json({ error: 'Failed to answer question about this PDF.' });
  }
});

router.delete('/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const doc = await db.getPdf(String(req.params.id));
    if (!doc || doc.userId !== req.user!.id) {
      res.status(404).json({ error: 'PDF document not found.' });
      return;
    }
    await db.deletePdf(doc.id);
    res.json({ deleted: true });
  } catch (err) {
    console.error('[PDF Delete]', err);
    res.status(500).json({ error: 'Failed to delete PDF document.' });
  }
});

export default router;
