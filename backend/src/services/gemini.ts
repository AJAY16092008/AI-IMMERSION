import { env, isGeminiConfigured } from '../config/env.js';

export class GeminiConfigError extends Error {
  statusCode = 503;
  constructor(message: string) {
    super(message);
    this.name = 'GeminiConfigError';
  }
}

export class GeminiApiError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = 'GeminiApiError';
    this.statusCode = statusCode;
  }
}

export interface GeminiConversationTurn {
  role: 'user' | 'model';
  text: string;
}

interface GenerateOptions {
  systemInstruction: string;
  prompt: string;
  history?: GeminiConversationTurn[];
  jsonMode?: boolean;
  temperature?: number;
  maxOutputTokens?: number;
}

export async function generateWithGemini(options: GenerateOptions): Promise<string> {
  if (!isGeminiConfigured()) {
    throw new GeminiConfigError(
      'GEMINI_API_KEY is not configured on the backend server. Add a valid Gemini API key in backend/.env to enable live AI responses.'
    );
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.geminiModel
  )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;

  const contents = [
    ...(options.history ?? []).map((turn) => ({
      role: turn.role,
      parts: [{ text: turn.text }],
    })),
    {
      role: 'user',
      parts: [{ text: options.prompt }],
    },
  ];

  const body: Record<string, unknown> = {
    system_instruction: {
      parts: [{ text: options.systemInstruction }],
    },
    contents,
    generationConfig: {
      temperature: options.temperature ?? 0.5,
      maxOutputTokens: options.maxOutputTokens ?? 4096,
      ...(options.jsonMode ? { responseMimeType: 'application/json' } : {}),
    },
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    let details = `Gemini API returned HTTP ${response.status}`;
    try {
      const errJson = (await response.json()) as { error?: { message?: string } };
      if (errJson.error?.message) {
        details = errJson.error.message;
      }
    } catch {
      // ignore parse failure
    }
    const status = response.status === 400 || response.status === 401 || response.status === 403 || response.status === 429
      ? response.status
      : 502;
    throw new GeminiApiError(details, status);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
      finishReason?: string;
    }>;
    promptFeedback?: { blockReason?: string };
  };

  if (data.promptFeedback?.blockReason) {
    throw new GeminiApiError(
      `Request was blocked by AI safety filters (${data.promptFeedback.blockReason}).`,
      400
    );
  }

  const text = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? '')
    .join('')
    .trim();

  if (!text) {
    throw new GeminiApiError('Gemini returned an empty response. Please try rephrasing.', 502);
  }

  return text;
}

export async function generateJsonWithGemini<T>(options: GenerateOptions): Promise<T> {
  const raw = await generateWithGemini({ ...options, jsonMode: true });
  const cleaned = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch (err) {
    console.error('[Gemini JSON Parse Error]', cleaned.slice(0, 400), err);
    throw new GeminiApiError('AI returned malformed structured output. Please try again.', 502);
  }
}
