import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  Award,
  Bell,
  BookOpen,
  Bot,
  Briefcase,
  CalendarCheck2,
  FileText,
  HelpCircle,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { apiRequest } from '../services/api';
import type {
  AcademicMaterialItem,
  AnnouncementItem,
  CareerReport,
  ChatSummary,
  PdfDocument,
} from '../types';
import { GlassCard } from '../components/GlassCard';
import { CampusLoader, ErrorBanner } from '../components/LoadingAndError';

interface StudentDashboardResponse {
  stats: {
    totalConversations: number;
    totalMessages: number;
    uploadedPdfs: number;
    quizzesTaken: number;
    averageQuizScore: number | null;
    attendancePercentage: number | null;
    attendanceStatus: string;
    careerReadinessScore: number | null;
  };
  recentChats: ChatSummary[];
  recentPdfs: PdfDocument[];
  quizChartData: Array<{ subject: string; score: number; difficulty: string }>;
  attendanceChartData: Array<{ subject: string; percentage: number; target: number }>;
  latestCareer: CareerReport | null;
  announcements: AnnouncementItem[];
  materials: AcademicMaterialItem[];
}

export const StudentDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<StudentDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMaterial, setSelectedMaterial] = useState<AcademicMaterialItem | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<StudentDashboardResponse>('/dashboard/student');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load student dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <CampusLoader label="Loading your AI Campus Dashboard..." />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {error && <ErrorBanner message={error} onRetry={() => void loadDashboard()} />}

      {/* Personalized Welcome Header */}
      <GlassCard glow tilt={false} className="p-6 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-200">
              <Sparkles className="h-3.5 w-3.5" />
              {user?.registerNumber} · {user?.department || 'Rathinam Technical Campus'}
            </div>
            <h1 className="font-display mt-3 text-2xl font-bold text-white sm:text-3xl">
              Welcome back, {user?.fullName}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Your Campus. Your Learning. Your AI. Track quizzes, attendance, PDFs, and career growth
              in real time.
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/assistant"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg hover:brightness-110 transition"
            >
              <Bot className="h-4 w-4" />
              Ask AI Tutor
            </Link>
            <Link
              to="/pdf"
              className="glass-subcard inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-100 hover:border-cyan-400/40 transition"
            >
              <FileText className="h-4 w-4 text-cyan-300" />
              Upload PDF
            </Link>
            <Link
              to="/quiz"
              className="glass-subcard inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-100 hover:border-violet-400/40 transition"
            >
              <HelpCircle className="h-4 w-4 text-violet-300" />
              Take AI Quiz
            </Link>
            <Link
              to="/career"
              className="glass-subcard inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-100 hover:border-emerald-400/40 transition"
            >
              <Briefcase className="h-4 w-4 text-emerald-300" />
              Career AI
            </Link>
          </div>
        </div>
      </GlassCard>

      {data && (
        <>
          {/* KPI Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <GlassCard className="p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>AI Conversations</span>
                <MessageSquare className="h-4 w-4 text-cyan-400" />
              </div>
              <div className="font-display mt-2 text-2xl font-bold text-white">
                {data.stats.totalConversations}
              </div>
              <div className="text-[11px] text-slate-400">{data.stats.totalMessages} total messages</div>
            </GlassCard>

            <GlassCard className="p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Uploaded PDFs</span>
                <FileText className="h-4 w-4 text-blue-400" />
              </div>
              <div className="font-display mt-2 text-2xl font-bold text-white">
                {data.stats.uploadedPdfs}
              </div>
              <div className="text-[11px] text-slate-400">Indexed in PDF Lab</div>
            </GlassCard>

            <GlassCard className="p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Quiz Performance</span>
                <Award className="h-4 w-4 text-violet-400" />
              </div>
              <div className="font-display mt-2 text-2xl font-bold text-violet-300">
                {data.stats.averageQuizScore !== null ? `${data.stats.averageQuizScore}%` : '--'}
              </div>
              <div className="text-[11px] text-slate-400">
                {data.stats.quizzesTaken} quizzes completed
              </div>
            </GlassCard>

            <GlassCard className="p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Attendance (Manual)</span>
                <CalendarCheck2 className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="font-display mt-2 text-2xl font-bold text-emerald-300">
                {data.stats.attendancePercentage !== null
                  ? `${data.stats.attendancePercentage}%`
                  : '--'}
              </div>
              <div className="text-[11px] text-slate-400">{data.stats.attendanceStatus}</div>
            </GlassCard>

            <GlassCard className="p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Career Readiness</span>
                <Briefcase className="h-4 w-4 text-fuchsia-400" />
              </div>
              <div className="font-display mt-2 text-2xl font-bold text-fuchsia-300">
                {data.stats.careerReadinessScore !== null
                  ? `${data.stats.careerReadinessScore}/100`
                  : '--'}
              </div>
              <div className="text-[11px] text-slate-400">
                {data.latestCareer ? data.latestCareer.input.targetRole : 'Run assessment'}
              </div>
            </GlassCard>
          </div>

          {/* Animated Charts Row */}
          <div className="grid gap-6 lg:grid-cols-2">
            <GlassCard tilt={false} className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-white">
                  Quiz Score Trajectory
                </h2>
                <Link to="/quiz" className="inline-flex items-center gap-1 text-xs text-cyan-300">
                  Open Quizzes <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {data.quizChartData.length === 0 ? (
                <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-white/10 text-xs text-slate-400">
                  Complete your first AI Quiz to plot score analytics.
                </div>
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.quizChartData}>
                      <defs>
                        <linearGradient id="quizGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.5} />
                          <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                      <XAxis dataKey="subject" stroke="#94a3b8" fontSize={11} />
                      <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#070b1e',
                          border: '1px solid rgba(34,211,238,0.35)',
                          borderRadius: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="score"
                        stroke="#22d3ee"
                        strokeWidth={2.5}
                        fill="url(#quizGrad)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </GlassCard>

            <GlassCard tilt={false} className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-white">
                  Attendance Overview (Self-Tracked)
                </h2>
                <Link
                  to="/attendance"
                  className="inline-flex items-center gap-1 text-xs text-cyan-300"
                >
                  Manage Attendance <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {data.attendanceChartData.length === 0 ? (
                <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-white/10 text-xs text-slate-400">
                  Log subjects in Attendance Tracker to visualize subject percentages.
                </div>
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.attendanceChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                      <XAxis dataKey="subject" stroke="#94a3b8" fontSize={11} />
                      <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#070b1e',
                          border: '1px solid rgba(139,92,246,0.35)',
                          borderRadius: '12px',
                        }}
                      />
                      <Bar dataKey="percentage" fill="#a855f7" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </GlassCard>
          </div>

          {/* Activity + Campus Announcements & Materials */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Recent Conversations & PDFs */}
            <GlassCard tilt={false} className="space-y-4 p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-white">Recent AI Chats</h3>
                <Link to="/assistant" className="text-xs text-cyan-300">
                  Open
                </Link>
              </div>
              {data.recentChats.length === 0 ? (
                <p className="text-xs text-slate-400">No study conversations yet.</p>
              ) : (
                <div className="space-y-2">
                  {data.recentChats.map((c) => (
                    <Link
                      key={c.id}
                      to="/assistant"
                      className="glass-subcard block rounded-xl p-3 hover:border-cyan-400/35 transition"
                    >
                      <div className="truncate text-xs font-semibold text-white">{c.title}</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {c.messageCount} messages · {c.mode}
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              <div className="border-t border-white/10 pt-3">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-white">Uploaded PDFs</h3>
                  <Link to="/pdf" className="text-xs text-cyan-300">
                    Open
                  </Link>
                </div>
                {data.recentPdfs.length === 0 ? (
                  <p className="text-xs text-slate-400">No PDFs uploaded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {data.recentPdfs.map((p) => (
                      <Link
                        key={p.id}
                        to="/pdf"
                        className="glass-subcard block rounded-xl p-2.5 hover:border-cyan-400/35 transition"
                      >
                        <div className="truncate text-xs font-semibold text-white">{p.title}</div>
                        <div className="text-[11px] text-slate-400">{p.pageCount} pages</div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </GlassCard>

            {/* Campus Announcements */}
            <GlassCard tilt={false} className="p-5">
              <div className="mb-3 flex items-center gap-2">
                <Bell className="h-4 w-4 text-cyan-300" />
                <h3 className="font-display text-sm font-bold text-white">
                  Campus Announcements
                </h3>
              </div>
              {data.announcements.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/10 p-4 text-xs text-slate-400">
                  No announcements published by campus administrators yet.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {data.announcements.map((a) => (
                    <div key={a.id} className="glass-subcard rounded-xl p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{a.title}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                            a.priority === 'urgent'
                              ? 'bg-rose-500/20 text-rose-200'
                              : a.priority === 'important'
                                ? 'bg-amber-500/20 text-amber-200'
                                : 'bg-cyan-500/20 text-cyan-200'
                          }`}
                        >
                          {a.priority}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-300">{a.message}</p>
                      <div className="mt-2 text-[10px] text-slate-400">
                        By {a.authorName} · {new Date(a.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>

            {/* Academic Study Materials */}
            <GlassCard tilt={false} className="p-5">
              <div className="mb-3 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-violet-300" />
                <h3 className="font-display text-sm font-bold text-white">
                  Faculty Study Materials
                </h3>
              </div>
              {data.materials.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/10 p-4 text-xs text-slate-400">
                  No faculty study notes published yet.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {data.materials.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => setSelectedMaterial(m)}
                      className="glass-subcard cursor-pointer rounded-xl p-3.5 hover:border-violet-400/40 transition"
                    >
                      <div className="text-xs font-bold text-white">{m.title}</div>
                      <div className="mt-0.5 text-[11px] text-violet-300">
                        {m.subject} · {m.semester}
                      </div>
                      {m.description && (
                        <p className="mt-1 text-xs text-slate-400 line-clamp-2">{m.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          </div>
        </>
      )}

      {/* Material Reader Modal */}
      {selectedMaterial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <GlassCard glow tilt={false} className="max-h-[85vh] w-full max-w-2xl overflow-y-auto p-6">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
              <div>
                <span className="font-mono text-xs text-violet-300">
                  {selectedMaterial.subject} · {selectedMaterial.semester}
                </span>
                <h2 className="font-display text-xl font-bold text-white">
                  {selectedMaterial.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMaterial(null)}
                className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-slate-200 hover:bg-white/10"
              >
                Close
              </button>
            </div>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
              {selectedMaterial.contentText}
            </p>
          </GlassCard>
        </div>
      )}
    </div>
  );
};
