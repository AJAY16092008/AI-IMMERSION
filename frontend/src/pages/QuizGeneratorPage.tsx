import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  FileText,
  HelpCircle,
  Play,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import type { CampusQuizTemplate, PdfDocument, QuizSession } from '../types';
import { GlassCard } from '../components/GlassCard';
import { CampusLoader, EmptyState, ErrorBanner } from '../components/LoadingAndError';

export const QuizGeneratorPage: React.FC = () => {
  const [sourceMode, setSourceMode] = useState<'subject' | 'pdf'>('subject');
  const [subject, setSubject] = useState('Data Structures & Algorithms');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [count, setCount] = useState(5);
  const [selectedPdfId, setSelectedPdfId] = useState('');

  const [pdfs, setPdfs] = useState<PdfDocument[]>([]);
  const [history, setHistory] = useState<QuizSession[]>([]);
  const [campusQuizzes, setCampusQuizzes] = useState<CampusQuizTemplate[]>([]);

  const [activeQuiz, setActiveQuiz] = useState<QuizSession | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [initialDuration, setInitialDuration] = useState(0);

  const [loadingInit, setLoadingInit] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoadingInit(true);
    try {
      const [histRes, pdfRes] = await Promise.all([
        apiRequest<{ attempts: QuizSession[]; campusQuizzes: CampusQuizTemplate[] }>('/quiz/history'),
        apiRequest<{ documents: PdfDocument[] }>('/pdf'),
      ]);
      setHistory(histRes.attempts);
      setCampusQuizzes(histRes.campusQuizzes);
      setPdfs(pdfRes.documents);
      if (pdfRes.documents.length > 0 && !selectedPdfId) {
        setSelectedPdfId(pdfRes.documents[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load quiz workspace.');
    } finally {
      setLoadingInit(false);
    }
  }, [selectedPdfId]);

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submitQuiz = useCallback(
    async (quizToSubmit: QuizSession, finalAnswers: number[], elapsedSec: number) => {
      if (submitting) return;
      setSubmitting(true);
      setError(null);
      try {
        const res = await apiRequest<{ quiz: QuizSession }>(`/quiz/${quizToSubmit.id}/submit`, {
          method: 'POST',
          body: JSON.stringify({
            answers: finalAnswers,
            timeTakenSeconds: elapsedSec,
          }),
        });
        setActiveQuiz(res.quiz);
        setHistory((prev) => [res.quiz, ...prev.filter((q) => q.id !== res.quiz.id)]);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to submit quiz.');
      } finally {
        setSubmitting(false);
      }
    },
    [submitting]
  );

  // Countdown timer while quiz is active and not yet completed
  useEffect(() => {
    if (!activeQuiz || activeQuiz.completedAt) return;
    if (secondsLeft <= 0) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void submitQuiz(activeQuiz, answers, initialDuration);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [activeQuiz, answers, initialDuration, secondsLeft, submitQuiz]);

  const startSession = (quiz: QuizSession) => {
    const duration = quiz.totalQuestions * 60;
    setActiveQuiz(quiz);
    setCurrentIdx(0);
    setAnswers(new Array(quiz.totalQuestions).fill(-1));
    setInitialDuration(duration);
    setSecondsLeft(duration);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (sourceMode === 'subject' && !subject.trim()) {
      setError('Please enter a subject or topic.');
      return;
    }
    if (sourceMode === 'pdf' && !selectedPdfId) {
      setError('Please upload a PDF in PDF Intelligence first.');
      return;
    }

    setGenerating(true);
    try {
      const res = await apiRequest<{ quiz: QuizSession }>('/quiz/generate', {
        method: 'POST',
        body: JSON.stringify({
          subject: subject.trim(),
          difficulty,
          count,
          pdfId: sourceMode === 'pdf' ? selectedPdfId : undefined,
        }),
      });
      startSession(res.quiz);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Quiz generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handleStartCampusQuiz = async (templateId: string) => {
    setError(null);
    setGenerating(true);
    try {
      const res = await apiRequest<{ quiz: QuizSession }>(`/quiz/start-campus/${templateId}`, {
        method: 'POST',
      });
      startSession(res.quiz);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start campus quiz.');
    } finally {
      setGenerating(false);
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {/* ACTIVE QUIZ OR REVIEW VIEW */}
      {activeQuiz ? (
        <GlassCard glow tilt={false} className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <span className="font-mono text-xs uppercase tracking-wider text-cyan-300">
                {activeQuiz.difficulty} · {activeQuiz.sourceType.toUpperCase()} QUIZ
              </span>
              <h1 className="font-display text-xl font-bold text-white">{activeQuiz.subject}</h1>
            </div>

            {!activeQuiz.completedAt ? (
              <div className="flex items-center gap-3">
                <div
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-sm font-bold ${
                    secondsLeft < 30
                      ? 'border-rose-400/50 bg-rose-500/20 text-rose-200 animate-pulse'
                      : 'border-cyan-400/35 bg-cyan-500/15 text-cyan-200'
                  }`}
                >
                  <Clock className="h-4 w-4" />
                  {formatTime(secondsLeft)}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveQuiz(null)}
                  className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-slate-300 hover:bg-white/10"
                >
                  Exit
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setActiveQuiz(null)}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-500/20 border border-cyan-400/40 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/30"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Back to Quiz Generator
              </button>
            )}
          </div>

          {/* Taking Quiz */}
          {!activeQuiz.completedAt ? (
            <div className="mt-6 space-y-6">
              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>
                    Question {currentIdx + 1} of {activeQuiz.totalQuestions}
                  </span>
                  <span>
                    {answers.filter((a) => a !== -1).length}/{activeQuiz.totalQuestions} answered
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all duration-300"
                    style={{ width: `${((currentIdx + 1) / activeQuiz.totalQuestions) * 100}%` }}
                  />
                </div>
              </div>

              {/* Question Card */}
              <div className="glass-subcard rounded-2xl p-5 sm:p-6">
                <h2 className="font-display text-base font-semibold text-white sm:text-lg">
                  {activeQuiz.questions[currentIdx].question}
                </h2>
                <div className="mt-4 grid gap-3">
                  {activeQuiz.questions[currentIdx].options.map((opt, oIdx) => {
                    const selected = answers[currentIdx] === oIdx;
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => {
                          setAnswers((prev) => {
                            const next = [...prev];
                            next[currentIdx] = oIdx;
                            return next;
                          });
                        }}
                        className={`flex items-center gap-3 rounded-xl border p-3.5 text-left text-sm transition ${
                          selected
                            ? 'border-cyan-400 bg-cyan-500/20 text-white shadow-[0_0_20px_rgba(34,211,238,0.2)]'
                            : 'border-white/10 bg-white/5 text-slate-200 hover:border-white/25 hover:bg-white/10'
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                            selected ? 'bg-cyan-400 text-slate-950' : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          {String.fromCharCode(65 + oIdx)}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Navigation Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 disabled:opacity-40"
                >
                  Previous
                </button>

                <div className="flex flex-wrap gap-1.5">
                  {activeQuiz.questions.map((q, idx) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      className={`h-8 w-8 rounded-lg font-mono text-xs font-semibold transition ${
                        idx === currentIdx
                          ? 'bg-cyan-400 text-slate-950'
                          : answers[idx] !== -1
                            ? 'bg-violet-500/30 text-violet-200 border border-violet-400/40'
                            : 'bg-white/5 text-slate-400'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>

                {currentIdx < activeQuiz.totalQuestions - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentIdx((i) => Math.min(activeQuiz.totalQuestions - 1, i + 1))
                    }
                    className="rounded-xl bg-cyan-500/25 border border-cyan-400/40 px-5 py-2 text-xs font-semibold text-cyan-100 hover:bg-cyan-500/35"
                  >
                    Next Question
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() =>
                      void submitQuiz(activeQuiz, answers, Math.max(1, initialDuration - secondsLeft))
                    }
                    className="rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-6 py-2.5 text-xs font-semibold text-white shadow-lg hover:brightness-110 disabled:opacity-50"
                  >
                    {submitting ? 'Grading...' : 'Submit Quiz'}
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Score & Review Screen */
            <div className="mt-6 space-y-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="glass-subcard rounded-2xl p-4 text-center">
                  <div className="text-xs text-slate-400">Final Score</div>
                  <div className="font-display mt-1 text-3xl font-bold text-cyan-300">
                    {activeQuiz.score} / {activeQuiz.totalQuestions}
                  </div>
                </div>
                <div className="glass-subcard rounded-2xl p-4 text-center">
                  <div className="text-xs text-slate-400">Accuracy</div>
                  <div className="font-display mt-1 text-3xl font-bold text-violet-300">
                    {activeQuiz.percentage}%
                  </div>
                </div>
                <div className="glass-subcard rounded-2xl p-4 text-center">
                  <div className="text-xs text-slate-400">Time Taken</div>
                  <div className="font-display mt-1 text-3xl font-bold text-emerald-300">
                    {formatTime(activeQuiz.timeTakenSeconds || 0)}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-display text-base font-bold text-white">
                  Detailed Question Review & Explanations
                </h3>
                {activeQuiz.questions.map((q, idx) => {
                  const chosen = activeQuiz.selectedAnswers?.[idx] ?? -1;
                  const isCorrect = chosen === q.correctIndex;
                  return (
                    <div
                      key={q.id}
                      className={`glass-subcard rounded-2xl border p-4 ${
                        isCorrect ? 'border-emerald-400/35' : 'border-rose-400/35'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="text-sm font-semibold text-white">
                          {idx + 1}. {q.question}
                        </div>
                        {isCorrect ? (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                        ) : (
                          <XCircle className="h-5 w-5 shrink-0 text-rose-400" />
                        )}
                      </div>
                      <div className="mt-2.5 grid gap-1.5 text-xs">
                        <div className="text-slate-300">
                          Your answer:{' '}
                          <span className={isCorrect ? 'text-emerald-300 font-semibold' : 'text-rose-300 font-semibold'}>
                            {chosen >= 0 ? q.options[chosen] : 'Not answered'}
                          </span>
                        </div>
                        {!isCorrect && (
                          <div className="text-emerald-300">
                            Correct answer: <span className="font-semibold">{q.options[q.correctIndex]}</span>
                          </div>
                        )}
                        <div className="mt-1 rounded-xl bg-white/5 p-2.5 text-slate-300">
                          <span className="font-semibold text-cyan-300">Explanation: </span>
                          {q.explanation}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </GlassCard>
      ) : (
        /* QUIZ SETUP & HISTORY */
        <div className="grid gap-6 lg:grid-cols-12">
          <GlassCard glow tilt={false} className="p-6 lg:col-span-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 text-white">
                <HelpCircle className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-lg font-bold text-white">AI Quiz Generator</h1>
                <p className="text-xs text-slate-400">
                  Adaptive MCQs from any subject or uploaded study PDF
                </p>
              </div>
            </div>

            <form onSubmit={handleGenerate} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-white/5 p-1">
                <button
                  type="button"
                  onClick={() => setSourceMode('subject')}
                  className={`rounded-lg py-2 text-xs font-semibold transition ${
                    sourceMode === 'subject'
                      ? 'bg-cyan-500/25 text-cyan-100 border border-cyan-400/35'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  By Subject / Topic
                </button>
                <button
                  type="button"
                  onClick={() => setSourceMode('pdf')}
                  className={`rounded-lg py-2 text-xs font-semibold transition ${
                    sourceMode === 'pdf'
                      ? 'bg-violet-500/25 text-violet-100 border border-violet-400/35'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  From Uploaded PDF
                </button>
              </div>

              {sourceMode === 'pdf' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Select Uploaded PDF
                  </label>
                  {pdfs.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-white/15 p-3 text-xs text-slate-400">
                      No uploaded PDFs found. Upload one in PDF Intelligence first.
                    </p>
                  ) : (
                    <select
                      value={selectedPdfId}
                      onChange={(e) => setSelectedPdfId(e.target.value)}
                      className="glass-input w-full rounded-xl px-3 py-2.5 text-xs"
                    >
                      {pdfs.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} ({p.pageCount} pages)
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  {sourceMode === 'pdf' ? 'Topic Focus (Optional)' : 'Subject or Topic *'}
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g., Operating Systems, DBMS Normalization, React Hooks"
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Difficulty
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
                    className="glass-input w-full rounded-xl px-3 py-2.5 text-xs"
                  >
                    <option value="easy">Easy (Fundamentals)</option>
                    <option value="medium">Medium (University Exam)</option>
                    <option value="hard">Hard (GATE / Placement)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Questions ({count})
                  </label>
                  <input
                    type="range"
                    min={3}
                    max={15}
                    value={count}
                    onChange={(e) => setCount(Number(e.target.value))}
                    className="mt-2.5 w-full accent-cyan-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={generating || (sourceMode === 'pdf' && !selectedPdfId)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 py-3 text-xs font-semibold text-white shadow-lg hover:brightness-110 disabled:opacity-45 transition"
              >
                {generating ? (
                  <>
                    <Sparkles className="h-4 w-4 animate-spin" />
                    Generating Live AI Quiz...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    Generate & Start Timed Quiz
                  </>
                )}
              </button>
            </form>
          </GlassCard>

          {/* Campus Quizzes + Attempt History */}
          <div className="space-y-6 lg:col-span-7">
            {campusQuizzes.length > 0 && (
              <GlassCard tilt={false} className="p-6">
                <h2 className="font-display mb-3 text-base font-bold text-white">
                  Faculty-Curated Campus Quizzes
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {campusQuizzes.map((cq) => (
                    <div key={cq.id} className="glass-subcard flex items-center justify-between rounded-xl p-3.5">
                      <div>
                        <div className="text-sm font-semibold text-white">{cq.title}</div>
                        <div className="text-xs text-slate-400">
                          {cq.subject} · {cq.questions.length} Qs · {cq.difficulty}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleStartCampusQuiz(cq.id)}
                        className="rounded-xl bg-cyan-500/20 border border-cyan-400/35 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/30"
                      >
                        Start
                      </button>
                    </div>
                  ))}
                </div>
              </GlassCard>
            )}

            <GlassCard tilt={false} className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-white">
                  Quiz Performance History
                </h2>
                <span className="font-mono text-xs text-cyan-300">{history.length} sessions</span>
              </div>

              {loadingInit ? (
                <CampusLoader compact label="Loading quiz history..." />
              ) : history.length === 0 ? (
                <EmptyState
                  icon={<Award className="h-6 w-6" />}
                  title="No Quiz Attempts Yet"
                  description="Generate an AI quiz on any subject or uploaded PDF to benchmark your readiness and inspect step-by-step explanations."
                />
              ) : (
                <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        if (item.completedAt) setActiveQuiz(item);
                        else startSession(item);
                      }}
                      className="glass-subcard flex cursor-pointer items-center justify-between rounded-xl p-3.5 hover:border-cyan-400/40 transition"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-white">
                            {item.subject}
                          </span>
                          {item.sourcePdfTitle && (
                            <FileText className="h-3.5 w-3.5 shrink-0 text-violet-300" />
                          )}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          {item.difficulty.toUpperCase()} · {item.totalQuestions} Questions ·{' '}
                          {new Date(item.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="text-right">
                        {typeof item.percentage === 'number' ? (
                          <span className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 font-mono text-xs font-bold text-emerald-300">
                            {item.score}/{item.totalQuestions} ({item.percentage}%)
                          </span>
                        ) : (
                          <span className="rounded-xl bg-amber-500/15 border border-amber-400/30 px-3 py-1 text-xs font-semibold text-amber-200">
                            Resume
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          </div>
        </div>
      )}
    </div>
  );
};
