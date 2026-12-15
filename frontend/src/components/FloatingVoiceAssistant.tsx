import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useVoice } from '../hooks/useVoice';
import { apiRequest } from '../services/api';
import type { ChatMessage } from '../types';
import { NeuralOrbCanvas } from './ThreeScene';
import { ErrorBanner } from './LoadingAndError';

export const FloatingVoiceAssistant: React.FC = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [chatId, setChatId] = useState<string | undefined>(undefined);
  const [lastAnswer, setLastAnswer] = useState<string>('');
  const [lastQuestion, setLastQuestion] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    isListening,
    isSpeaking,
    isMuted,
    voiceError,
    speechInputSupported,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    replayLast,
    toggleMute,
    clearVoiceError,
  } = useVoice();

  if (!user) return null;

  const sendQuestion = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || loading) return;
    setApiError(null);
    setLoading(true);
    setLastQuestion(clean);

    try {
      const res = await apiRequest<{ chat: { id: string }; reply: ChatMessage }>(
        '/assistant/ask',
        {
          method: 'POST',
          body: JSON.stringify({
            prompt: clean,
            chatId,
            mode: 'voice',
          }),
        }
      );
      setChatId(res.chat.id);
      setLastAnswer(res.reply.content);
      setInput('');
      speak(res.reply.content);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Voice AI request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleMicToggle = () => {
    clearVoiceError();
    if (isListening) {
      stopListening();
      return;
    }
    stopSpeaking();
    startListening((transcript, isFinal) => {
      setInput(transcript);
      if (isFinal && transcript.trim()) {
        void sendQuestion(transcript);
      }
    });
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ duration: 0.25 }}
            className="glass-panel glow-border w-[calc(100vw-2.5rem)] max-w-md overflow-hidden rounded-3xl p-4 sm:p-5"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 overflow-hidden rounded-full border border-cyan-400/30 bg-slate-950/60">
                  <NeuralOrbCanvas
                    size="mini"
                    activePulse={isListening || isSpeaking || loading}
                    className="h-full w-full"
                  />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-white">
                    Campus Voice AI Orb
                  </h3>
                  <p className="text-[11px] text-cyan-300">
                    {isListening
                      ? 'Listening to your voice...'
                      : loading
                        ? 'Thinking with Gemini AI...'
                        : isSpeaking
                          ? 'Speaking response aloud...'
                          : 'Ask anything hands-free or by text'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleMute}
                  title={isMuted ? 'Unmute voice output' : 'Mute voice output'}
                  className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 transition"
                >
                  {isMuted ? <VolumeX className="h-4 w-4 text-rose-300" /> : <Volume2 className="h-4 w-4 text-cyan-300" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    setOpen(false);
                  }}
                  title="Close voice assistant"
                  className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 transition"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="mt-3 max-h-72 space-y-3 overflow-y-auto pr-1">
              {(apiError || voiceError) && (
                <ErrorBanner
                  message={apiError || voiceError || ''}
                  onDismiss={() => {
                    setApiError(null);
                    clearVoiceError();
                  }}
                />
              )}

              {lastQuestion && (
                <div className="glass-subcard rounded-2xl px-3.5 py-2.5 text-xs text-cyan-200">
                  <span className="font-semibold text-cyan-400">You: </span>
                  {lastQuestion}
                </div>
              )}

              {loading && (
                <div className="glass-subcard flex items-center gap-3 rounded-2xl p-3.5 text-xs text-slate-300">
                  <Sparkles className="h-4 w-4 animate-spin text-cyan-400" />
                  Generating concise voice answer...
                </div>
              )}

              {lastAnswer && !loading && (
                <div className="glass-subcard space-y-2.5 rounded-2xl p-3.5 text-xs leading-relaxed text-slate-100">
                  <div className="whitespace-pre-wrap">{lastAnswer}</div>
                  <div className="flex items-center gap-2 border-t border-white/10 pt-2">
                    <button
                      type="button"
                      onClick={replayLast}
                      className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/30 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/25 transition"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Replay Audio
                    </button>
                    {isSpeaking && (
                      <button
                        type="button"
                        onClick={stopSpeaking}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-white/10 transition"
                      >
                        Stop Audio
                      </button>
                    )}
                  </div>
                </div>
              )}

              {!lastQuestion && !lastAnswer && !loading && (
                <div className="glass-subcard rounded-2xl p-4 text-center text-xs text-slate-400">
                  Tap the microphone to ask a quick academic question, or type below. Answers are
                  spoken aloud automatically unless muted.
                </div>
              )}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendQuestion(input);
              }}
              className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3"
            >
              <button
                type="button"
                onClick={handleMicToggle}
                disabled={!speechInputSupported && !isListening}
                title={
                  speechInputSupported
                    ? isListening
                      ? 'Stop listening'
                      : 'Speak question'
                    : 'Speech recognition unavailable in this browser'
                }
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${
                  isListening
                    ? 'animate-pulse border-rose-400 bg-rose-500/30 text-rose-100 shadow-[0_0_20px_rgba(244,63,94,0.5)]'
                    : 'border-cyan-400/35 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-40'
                }`}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask AI Voice Companion..."
                className="glass-input h-10 flex-1 rounded-xl px-3 text-xs"
              />

              <button
                type="submit"
                disabled={loading || !input.trim()}
                title="Send question"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white shadow-lg hover:brightness-110 disabled:opacity-40 transition"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating 3D Orb Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open Floating AI Voice Assistant"
        className="group relative flex h-16 w-16 items-center justify-center rounded-full border border-cyan-400/40 bg-slate-950/75 shadow-[0_0_32px_rgba(34,211,238,0.45)] backdrop-blur-xl hover:scale-105 transition"
      >
        <div className="h-14 w-14 overflow-hidden rounded-full">
          <NeuralOrbCanvas
            size="mini"
            activePulse={open || isListening || isSpeaking}
            className="h-full w-full"
          />
        </div>
        <span className="pointer-events-none absolute -top-2 right-0 rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-950 shadow">
          AI
        </span>
      </button>
    </div>
  );
};
