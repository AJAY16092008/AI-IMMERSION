import crypto from 'crypto';
import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { db } from '../services/database.js';
import {
  GeminiApiError,
  GeminiConfigError,
  generateWithGemini,
  type GeminiConversationTurn,
} from '../services/gemini.js';
import { recordUsage } from '../services/logger.js';
import type { ChatMessage, ChatSession } from '../types/index.js';

const router = Router();
router.use(requireAuth);

const STUDY_SYSTEM_PROMPT = `You are the AI Campus Intelligence Study Assistant for Rathinam Technical Campus.
Your job is to help engineering and technology students learn effectively:
- Explain difficult academic and engineering concepts in clear, simple English first, then offer deeper technical detail.
- Break down programming concepts with clean, well-commented code examples and time/space complexity notes when relevant.
- Provide structured step-by-step solutions for math, algorithms, circuits, or engineering problems.
- Support follow-up questions using the conversation history.
- Keep responses accurate, encouraging, well-formatted in clean Markdown, and honest if something is ambiguous.`;

const VOICE_SYSTEM_PROMPT = `You are the AI Campus Intelligence Voice Companion for Rathinam Technical Campus.
Because your answer will be read aloud via text-to-speech AND shown in a compact glass orb panel:
- Keep answers crisp, conversational, clear, and easy to follow when spoken aloud (typically 2-5 short paragraphs or numbered steps).
- Avoid heavy Markdown tables or ASCII art. Use clean plain sentences or concise bullet points.`;

router.get('/chats', async (req: AuthenticatedRequest, res) => {
  try {
    const chats = await db.listChats(req.user!.id);
    const summaries = chats.map((c) => ({
      id: c.id,
      title: c.title,
      mode: c.mode,
      messageCount: c.messages.length,
      lastMessage: c.messages[c.messages.length - 1]?.content.slice(0, 120) ?? '',
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    }));
    res.json({ chats: summaries });
  } catch (err) {
    console.error('[Assistant List Chats]', err);
    res.status(500).json({ error: 'Failed to load chat history.' });
  }
});

router.get('/chats/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const chat = await db.getChat(String(req.params.id));
    if (!chat || chat.userId !== req.user!.id) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
    res.json({ chat });
  } catch (err) {
    console.error('[Assistant Get Chat]', err);
    res.status(500).json({ error: 'Failed to load conversation.' });
  }
});

router.post('/ask', async (req: AuthenticatedRequest, res) => {
  try {
    const { prompt, chatId, mode = 'study' } = req.body as {
      prompt?: string;
      chatId?: string;
      mode?: 'study' | 'voice';
    };

    const cleanPrompt = (prompt || '').trim();
    if (!cleanPrompt) {
      res.status(400).json({ error: 'Please enter a question or prompt.' });
      return;
    }

    let session: ChatSession | null = null;
    if (chatId) {
      const existing = await db.getChat(chatId);
      if (existing && existing.userId === req.user!.id) {
        session = existing;
      }
    }

    const history: GeminiConversationTurn[] = (session?.messages ?? [])
      .slice(-14)
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        text: m.content,
      }));

    const aiReply = await generateWithGemini({
      systemInstruction: mode === 'voice' ? VOICE_SYSTEM_PROMPT : STUDY_SYSTEM_PROMPT,
      prompt: cleanPrompt,
      history,
      temperature: 0.45,
    });

    const now = new Date().toISOString();
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: cleanPrompt,
      timestamp: now,
      mode,
    };
    const aiMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: aiReply,
      timestamp: new Date().toISOString(),
      mode,
    };

    if (!session) {
      const titleSource = cleanPrompt.replace(/\s+/g, ' ');
      session = {
        id: crypto.randomUUID(),
        userId: req.user!.id,
        title: titleSource.length > 48 ? `${titleSource.slice(0, 48)}...` : titleSource,
        mode,
        messages: [userMsg, aiMsg],
        createdAt: now,
        updatedAt: aiMsg.timestamp,
      };
    } else {
      session.messages.push(userMsg, aiMsg);
      session.updatedAt = aiMsg.timestamp;
    }

    await db.saveChat(session);
    await recordUsage(
      req.user!.id,
      req.user!.fullName,
      mode === 'voice' ? 'voice' : 'assistant',
      `Asked: ${cleanPrompt.slice(0, 60)}`
    );

    res.json({
      chat: session,
      reply: aiMsg,
    });
  } catch (err) {
    if (err instanceof GeminiConfigError || err instanceof GeminiApiError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    console.error('[Assistant Ask]', err);
    res.status(500).json({ error: 'Failed to get a response from AI Study Assistant.' });
  }
});

router.delete('/chats/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const chat = await db.getChat(String(req.params.id));
    if (!chat || chat.userId !== req.user!.id) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
    await db.deleteChat(chat.id);
    res.json({ deleted: true });
  } catch (err) {
    console.error('[Assistant Delete Chat]', err);
    res.status(500).json({ error: 'Failed to delete conversation.' });
  }
});

export default router;
