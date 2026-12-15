import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bot,
  MessageSquarePlus,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Trash2,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useVoice } from '../hooks/useVoice';
import { apiRequest } from '../services/api';
import type { ChatMessage, ChatSession, ChatSummary } from '../types';
import { GlassCard } from '../components/GlassCard';
import { CampusLoader, EmptyState, ErrorBanner } from '../components/LoadingAndError';
import { MarkdownView } from '../components/MarkdownView';

const STARTER_PROMPTS = [
  'Explain Dijkstra’s shortest path algorithm in simple English with a Python example.',
  'How do Transformers and Self-Attention work? Give an intuitive analogy.',
  'Solve step-by-step: Find the eigenvalues of matrix [[4, 1], [2, 3]].',
  'Compare TCP vs UDP with real-world campus network examples.',
];

export const StudyAssistantPage: React.FC = () => {
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [activeChat, setActiveChat] = useState<ChatSession | null>(null);
  const [prompt, setPrompt] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingChat, setLoadingChat] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const {
    isListening,
    isSpeaking,
    voiceError,
    speechInputSupported,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    clearVoiceError,
  } = useVoice();

  const loadHistory = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await apiRequest<{ chats: ChatSummary[] }>('/assistant/chats');
      setChats(res.chats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load chat history.');
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChat?.messages.length, sending]);

  const openChat = async (id: string) => {
    setLoadingChat(true);
    setError(null);
    try {
      const res = await apiRequest<{ chat: ChatSession }>(`/assistant/chats/${id}`);
      setActiveChat(res.chat);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load conversation.');
    } finally {
      setLoadingChat(false);
    }
  };

  const handleDeleteChat = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await apiRequest(`/assistant/chats/${id}`, { method: 'DELETE' });
      setChats((prev) => prev.filter((c) => c.id !== id));
      if (activeChat?.id === id) setActiveChat(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete chat.');
    }
  };

  const handleSend = async (customPrompt?: string) => {
    const text = (customPrompt ?? prompt).trim();
    if (!text || sending) return;
    setError(null);
    setSending(true);

    try {
      const res = await apiRequest<{ chat: ChatSession; reply: ChatMessage }>('/assistant/ask', {
        method: 'POST',
        body: JSON.stringify({
          prompt: text,
          chatId: activeChat?.id,
          mode: 'study',
        }),
      });
      setActiveChat(res.chat);
      setPrompt('');
      await loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reach AI Study Assistant.');
    } finally {
      setSending(false);
    }
  };

  const handleVoiceMic = () => {
    clearVoiceError();
    if (isListening) {
      stopListening();
      return;
    }
    startListening((transcript) => {
      setPrompt(transcript);
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Chat History Sidebar */}
        <GlassCard tilt={false} className="flex flex-col p-4 lg:col-span-3 lg:h-[calc(100vh-8rem)]">
          <button
            type="button"
            onClick={() => {
              setActiveChat(null);
              setError(null);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 py-2.5 text-xs font-semibold text-white shadow-lg hover:brightness-110 transition"
          >
            <MessageSquarePlus className="h-4 w-4" />
            New Study Session
          </button>

          <div className="mt-4 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Chat History</span>
            <span>{chats.length}</span>
          </div>

          <div className="mt-2.5 flex-1 space-y-2 overflow-y-auto pr-1">
            {loadingList ? (
              <CampusLoader compact label="Loading history..." />
            ) : chats.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-slate-400">
                No previous conversations yet. Ask your first question!
              </p>
            ) : (
              chats.map((chat) => (
                <div
                  key={chat.id}
                  onClick={() => void openChat(chat.id)}
                  className={`group flex cursor-pointer items-start justify-between gap-2 rounded-xl border p-3 transition ${
                    activeChat?.id === chat.id
                      ? 'border-cyan-400/40 bg-cyan-500/15'
                      : 'border-white/5 bg-white/5 hover:border-white/15 hover:bg-white/10'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-white">{chat.title}</div>
                    <div className="mt-0.5 text-[10px] text-slate-400">
                      {chat.messageCount} msgs · {chat.mode === 'voice' ? 'Voice' : 'Study'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => void handleDeleteChat(chat.id, e)}
                    title="Delete conversation"
                    className="rounded-lg p-1 text-slate-400 opacity-70 hover:bg-rose-500/20 hover:text-rose-300 hover:opacity-100 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </GlassCard>

        {/* Main Chat Workspace */}
        <GlassCard
          glow
          tilt={false}
          className="flex flex-col p-4 sm:p-6 lg:col-span-9 lg:h-[calc(100vh-8rem)]"
        >
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-violet-600 text-white shadow-lg">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-lg font-bold text-white">
                  {activeChat ? activeChat.title : 'AI Study Assistant'}
                </h1>
                <p className="text-xs text-slate-400">
                  Simple English explanations, code walkthroughs, step-by-step math & follow-ups
                </p>
              </div>
            </div>

            {isSpeaking && (
              <button
                type="button"
                onClick={stopSpeaking}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200"
              >
                <VolumeX className="h-3.5 w-3.5" />
                Stop Voice Playback
              </button>
            )}
          </div>

          {(error || voiceError) && (
            <div className="mt-3">
              <ErrorBanner
                message={error || voiceError || ''}
                onDismiss={() => {
                  setError(null);
                  clearVoiceError();
                }}
              />
            </div>
          )}

          {/* Messages */}
          <div className="mt-4 flex-1 space-y-4 overflow-y-auto pr-1">
            {loadingChat ? (
              <CampusLoader label="Loading conversation..." />
            ) : !activeChat || activeChat.messages.length === 0 ? (
              <div className="space-y-6 py-6">
                <EmptyState
                  icon={<Sparkles className="h-6 w-6" />}
                  title="Start an Intelligent Study Session"
                  description="Ask any academic, coding, or engineering question. Your conversation persists automatically so you can ask follow-ups anytime."
                />
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {STARTER_PROMPTS.map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => void handleSend(sp)}
                      className="glass-subcard rounded-xl p-3.5 text-left text-xs text-slate-200 hover:border-cyan-400/40 hover:bg-cyan-500/10 transition"
                    >
                      {sp}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              activeChat.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'assistant' && (
                    <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 text-white">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-2xl p-4 ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-br from-cyan-500/25 to-blue-600/25 border border-cyan-400/30 text-white'
                        : 'glass-subcard text-slate-100'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
                    ) : (
                      <div className="space-y-3">
                        <MarkdownView content={msg.content} />
                        <div className="flex items-center justify-between border-t border-white/10 pt-2 text-[11px] text-slate-400">
                          <span>{new Date(msg.timestamp).toLocaleTimeString()}</span>
                          <button
                            type="button"
                            onClick={() => speak(msg.content)}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-cyan-300 hover:bg-white/10 transition"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            Read Aloud
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {msg.role === 'user' && (
                    <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-slate-200">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              ))
            )}

            {sending && (
              <div className="flex items-center gap-3 text-xs text-cyan-300">
                <Sparkles className="h-4 w-4 animate-spin" />
                AI Study Assistant is crafting a step-by-step explanation...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Prompt Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="mt-4 flex items-end gap-2 border-t border-white/10 pt-3.5"
          >
            <button
              type="button"
              onClick={handleVoiceMic}
              disabled={!speechInputSupported && !isListening}
              title={isListening ? 'Stop recording' : 'Speak your question'}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition ${
                isListening
                  ? 'animate-pulse border-rose-400 bg-rose-500/30 text-rose-100'
                  : 'border-white/15 bg-white/5 text-cyan-300 hover:bg-white/10 disabled:opacity-40'
              }`}
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>

            <textarea
              rows={1}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              placeholder="Ask an academic question, paste code to debug, or ask a follow-up..."
              className="glass-input max-h-32 min-h-[44px] flex-1 resize-none rounded-xl px-3.5 py-2.5 text-sm"
            />

            <button
              type="submit"
              disabled={sending || !prompt.trim()}
              className="flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-5 text-sm font-semibold text-white shadow-lg hover:brightness-110 disabled:opacity-40 transition"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Ask AI</span>
            </button>
          </form>
        </GlassCard>
      </div>
    </div>
  );
};
