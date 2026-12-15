import React, { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  BellPlus,
  BookPlus,
  CheckCircle2,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { apiRequest } from '../services/api';
import type {
  AcademicMaterialItem,
  AnnouncementItem,
  CampusQuizTemplate,
  UsageLogItem,
  UserProfile,
} from '../types';
import { GlassCard } from '../components/GlassCard';
import { CampusLoader, ErrorBanner } from '../components/LoadingAndError';

interface AdminOverviewResponse {
  systemHealth: {
    storageMode: 'firebase' | 'local';
    geminiConfigured: boolean;
    geminiModel: string;
  };
  counts: {
    totalUsers: number;
    totalStudents: number;
    totalAdmins: number;
    totalChats: number;
    totalPdfs: number;
    totalQuizzes: number;
    totalCareerReports: number;
  };
  students: UserProfile[];
  announcements: AnnouncementItem[];
  materials: AcademicMaterialItem[];
  campusQuizzes: CampusQuizTemplate[];
  usageLogs: UsageLogItem[];
  moduleUsageChart: Array<{ module: string; count: number }>;
}

export const AdminDashboardPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [tab, setTab] = useState<'students' | 'announcements' | 'materials' | 'quizzes' | 'logs'>(
    'students'
  );
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Announcement form
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [annCategory, setAnnCategory] = useState<AnnouncementItem['category']>('academic');
  const [annPriority, setAnnPriority] = useState<AnnouncementItem['priority']>('normal');

  // Material form
  const [matTitle, setMatTitle] = useState('');
  const [matSubject, setMatSubject] = useState('');
  const [matSemester, setMatSemester] = useState('IV Semester');
  const [matDesc, setMatDesc] = useState('');
  const [matContent, setMatContent] = useState('');

  // Campus Quiz form
  const [quizTitle, setQuizTitle] = useState('');
  const [quizSubject, setQuizSubject] = useState('');
  const [quizDifficulty, setQuizDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [qPrompt, setQPrompt] = useState('');
  const [qOpts, setQOpts] = useState(['', '', '', '']);
  const [qCorrect, setQCorrect] = useState(0);
  const [qExp, setQExp] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<AdminOverviewResponse>('/admin/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const showToast = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  const handleToggleRole = async (target: UserProfile) => {
    const nextRole = target.role === 'admin' ? 'student' : 'admin';
    try {
      await apiRequest(`/admin/students/${target.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      });
      showToast(`Updated ${target.fullName} to ${nextRole}.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update role.');
    }
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/admin/announcements', {
        method: 'POST',
        body: JSON.stringify({
          title: annTitle,
          message: annMessage,
          category: annCategory,
          priority: annPriority,
        }),
      });
      setAnnTitle('');
      setAnnMessage('');
      showToast('Announcement published to campus feed.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish announcement.');
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      await apiRequest(`/admin/announcements/${id}`, { method: 'DELETE' });
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete announcement.');
    }
  };

  const handlePublishMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/admin/materials', {
        method: 'POST',
        body: JSON.stringify({
          title: matTitle,
          subject: matSubject,
          semester: matSemester,
          description: matDesc,
          contentText: matContent,
        }),
      });
      setMatTitle('');
      setMatSubject('');
      setMatDesc('');
      setMatContent('');
      showToast('Academic study material published.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish study material.');
    }
  };

  const handleDeleteMaterial = async (id: string) => {
    try {
      await apiRequest(`/admin/materials/${id}`, { method: 'DELETE' });
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete material.');
    }
  };

  const handleCreateCampusQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (qOpts.some((o) => !o.trim())) {
      setError('All 4 options are required.');
      return;
    }
    try {
      await apiRequest('/admin/quizzes', {
        method: 'POST',
        body: JSON.stringify({
          title: quizTitle,
          subject: quizSubject,
          difficulty: quizDifficulty,
          questions: [
            {
              question: qPrompt,
              options: qOpts,
              correctIndex: qCorrect,
              explanation: qExp,
            },
          ],
        }),
      });
      setQuizTitle('');
      setQuizSubject('');
      setQPrompt('');
      setQOpts(['', '', '', '']);
      setQExp('');
      showToast('Campus quiz published to AI Quiz Lab.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create campus quiz.');
    }
  };

  const handleDeleteCampusQuiz = async (id: string) => {
    try {
      await apiRequest(`/admin/quizzes/${id}`, { method: 'DELETE' });
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete campus quiz.');
    }
  };

  if (loading && !data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <CampusLoader label="Loading Campus Command Center..." />
      </div>
    );
  }

  const filteredUsers =
    data?.students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(search.toLowerCase()) ||
        s.email.toLowerCase().includes(search.toLowerCase()) ||
        s.registerNumber.toLowerCase().includes(search.toLowerCase())
    ) ?? [];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <GlassCard glow tilt={false} className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-500 text-white shadow-lg">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-white">
                Campus Admin Command Center
              </h1>
              <p className="text-xs text-slate-300">
                Manage students, academic materials, campus quizzes, announcements & AI telemetry
              </p>
            </div>
          </div>

          {data && (
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-slate-200">
                DB: {data.systemHealth.storageMode.toUpperCase()}
              </span>
              <span
                className={`rounded-xl border px-3 py-1.5 font-mono ${
                  data.systemHealth.geminiConfigured
                    ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                    : 'border-amber-400/35 bg-amber-500/15 text-amber-200'
                }`}
              >
                AI: {data.systemHealth.geminiConfigured ? data.systemHealth.geminiModel : 'KEY NEEDED'}
              </span>
            </div>
          )}
        </div>
      </GlassCard>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-200">
          <CheckCircle2 className="h-4 w-4" />
          {successMsg}
        </div>
      )}

      {data && (
        <>
          {/* Counts + Telemetry Chart */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: 'Total Users', val: data.counts.totalUsers },
              { label: 'Students', val: data.counts.totalStudents },
              { label: 'Study Chats', val: data.counts.totalChats },
              { label: 'PDFs Indexed', val: data.counts.totalPdfs },
              { label: 'Quizzes Taken', val: data.counts.totalQuizzes },
            ].map((c) => (
              <GlassCard key={c.label} className="p-4">
                <div className="text-xs text-slate-400">{c.label}</div>
                <div className="font-display mt-1 text-2xl font-bold text-cyan-300">{c.val}</div>
              </GlassCard>
            ))}
          </div>

          {data.moduleUsageChart.length > 0 && (
            <GlassCard tilt={false} className="p-6">
              <h2 className="font-display mb-3 text-base font-bold text-white">
                Platform Module Usage Telemetry
              </h2>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.moduleUsageChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis dataKey="module" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#070b1e',
                        border: '1px solid rgba(34,211,238,0.35)',
                        borderRadius: '12px',
                      }}
                    />
                    <Bar dataKey="count" fill="#22d3ee" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>
          )}

          {/* Management Tabs */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'students', label: `Users (${data.students.length})`, icon: Users },
              {
                id: 'announcements',
                label: `Announcements (${data.announcements.length})`,
                icon: BellPlus,
              },
              { id: 'materials', label: `Study Materials (${data.materials.length})`, icon: BookPlus },
              { id: 'quizzes', label: `Campus Quizzes (${data.campusQuizzes.length})`, icon: Plus },
              { id: 'logs', label: `Usage Logs (${data.usageLogs.length})`, icon: Activity },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id as typeof tab)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                    tab === t.id
                      ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-100'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* STUDENTS TAB */}
          {tab === 'students' && (
            <GlassCard tilt={false} className="p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-base font-bold text-white">
                  Registered Students & Faculty Accounts
                </h2>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, reg no, or email..."
                  className="glass-input w-full max-w-xs rounded-xl px-3.5 py-2 text-xs"
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400">
                      <th className="py-2.5 pr-4">Name</th>
                      <th className="py-2.5 pr-4">Register No</th>
                      <th className="py-2.5 pr-4">Email</th>
                      <th className="py-2.5 pr-4">Department</th>
                      <th className="py-2.5 pr-4">Role</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredUsers.map((u) => (
                      <tr key={u.id} className="text-slate-200">
                        <td className="py-3 pr-4 font-semibold text-white">{u.fullName}</td>
                        <td className="py-3 pr-4 font-mono text-cyan-300">{u.registerNumber}</td>
                        <td className="py-3 pr-4">{u.email}</td>
                        <td className="py-3 pr-4">{u.department || '-'}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                              u.role === 'admin'
                                ? 'bg-violet-500/20 text-violet-200 border border-violet-400/35'
                                : 'bg-cyan-500/15 text-cyan-200 border border-cyan-400/25'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          {u.id !== currentUser?.id && (
                            <button
                              type="button"
                              onClick={() => void handleToggleRole(u)}
                              className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] hover:bg-white/15"
                            >
                              Make {u.role === 'admin' ? 'Student' : 'Admin'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </GlassCard>
          )}

          {/* ANNOUNCEMENTS TAB */}
          {tab === 'announcements' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <GlassCard tilt={false} className="p-6 lg:col-span-5">
                <h2 className="font-display mb-4 text-base font-bold text-white">
                  Publish Campus Announcement
                </h2>
                <form onSubmit={handlePublishAnnouncement} className="space-y-3">
                  <input
                    type="text"
                    required
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="Announcement Title"
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={annCategory}
                      onChange={(e) =>
                        setAnnCategory(e.target.value as AnnouncementItem['category'])
                      }
                      className="glass-input rounded-xl px-3 py-2 text-xs"
                    >
                      <option value="academic">Academic</option>
                      <option value="exam">Exam Cell</option>
                      <option value="event">Campus Event</option>
                      <option value="ai_campus">AI Campus Update</option>
                    </select>
                    <select
                      value={annPriority}
                      onChange={(e) =>
                        setAnnPriority(e.target.value as AnnouncementItem['priority'])
                      }
                      className="glass-input rounded-xl px-3 py-2 text-xs"
                    >
                      <option value="normal">Normal</option>
                      <option value="important">Important</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                  <textarea
                    rows={4}
                    required
                    value={annMessage}
                    onChange={(e) => setAnnMessage(e.target.value)}
                    placeholder="Write announcement details..."
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 py-2.5 text-xs font-semibold text-white"
                  >
                    Publish Announcement
                  </button>
                </form>
              </GlassCard>

              <GlassCard tilt={false} className="space-y-3 p-6 lg:col-span-7">
                <h2 className="font-display text-base font-bold text-white">
                  Active Announcements
                </h2>
                {data.announcements.map((a) => (
                  <div
                    key={a.id}
                    className="glass-subcard flex items-start justify-between gap-3 rounded-xl p-4"
                  >
                    <div>
                      <div className="text-sm font-bold text-white">{a.title}</div>
                      <p className="mt-1 text-xs text-slate-300">{a.message}</p>
                      <div className="mt-1.5 text-[10px] text-slate-400">
                        {a.category} · {a.priority} · {new Date(a.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteAnnouncement(a.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </GlassCard>
            </div>
          )}

          {/* MATERIALS TAB */}
          {tab === 'materials' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <GlassCard tilt={false} className="p-6 lg:col-span-5">
                <h2 className="font-display mb-4 text-base font-bold text-white">
                  Publish Study Material
                </h2>
                <form onSubmit={handlePublishMaterial} className="space-y-3">
                  <input
                    type="text"
                    required
                    value={matTitle}
                    onChange={(e) => setMatTitle(e.target.value)}
                    placeholder="Material Title"
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={matSubject}
                      onChange={(e) => setMatSubject(e.target.value)}
                      placeholder="Subject (e.g. Machine Learning)"
                      className="glass-input rounded-xl px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={matSemester}
                      onChange={(e) => setMatSemester(e.target.value)}
                      placeholder="Semester"
                      className="glass-input rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={matDesc}
                    onChange={(e) => setMatDesc(e.target.value)}
                    placeholder="Short description"
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-xs"
                  />
                  <textarea
                    rows={5}
                    required
                    value={matContent}
                    onChange={(e) => setMatContent(e.target.value)}
                    placeholder="Full lecture summary, formulas, or syllabus notes..."
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 py-2.5 text-xs font-semibold text-white"
                  >
                    Publish Material
                  </button>
                </form>
              </GlassCard>

              <GlassCard tilt={false} className="space-y-3 p-6 lg:col-span-7">
                <h2 className="font-display text-base font-bold text-white">
                  Published Academic Content
                </h2>
                {data.materials.map((m) => (
                  <div
                    key={m.id}
                    className="glass-subcard flex items-start justify-between gap-3 rounded-xl p-4"
                  >
                    <div>
                      <div className="text-sm font-bold text-white">{m.title}</div>
                      <div className="text-xs text-violet-300">
                        {m.subject} · {m.semester}
                      </div>
                      <p className="mt-1 text-xs text-slate-300 line-clamp-2">{m.contentText}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteMaterial(m.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </GlassCard>
            </div>
          )}

          {/* QUIZZES TAB */}
          {tab === 'quizzes' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <GlassCard tilt={false} className="p-6 lg:col-span-5">
                <h2 className="font-display mb-4 text-base font-bold text-white">
                  Create Campus Quiz Question
                </h2>
                <form onSubmit={handleCreateCampusQuiz} className="space-y-3">
                  <input
                    type="text"
                    required
                    value={quizTitle}
                    onChange={(e) => setQuizTitle(e.target.value)}
                    placeholder="Quiz Title (e.g., AI Unit 1 Assessment)"
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={quizSubject}
                      onChange={(e) => setQuizSubject(e.target.value)}
                      placeholder="Subject"
                      className="glass-input rounded-xl px-3 py-2 text-xs"
                    />
                    <select
                      value={quizDifficulty}
                      onChange={(e) =>
                        setQuizDifficulty(e.target.value as 'easy' | 'medium' | 'hard')
                      }
                      className="glass-input rounded-xl px-3 py-2 text-xs"
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    required
                    value={qPrompt}
                    onChange={(e) => setQPrompt(e.target.value)}
                    placeholder="Question text"
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    {qOpts.map((opt, idx) => (
                      <input
                        key={idx}
                        type="text"
                        required
                        value={opt}
                        onChange={(e) =>
                          setQOpts((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                        }
                        placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                        className="glass-input rounded-xl px-3 py-2 text-xs"
                      />
                    ))}
                  </div>
                  <select
                    value={qCorrect}
                    onChange={(e) => setQCorrect(Number(e.target.value))}
                    className="glass-input w-full rounded-xl px-3 py-2 text-xs"
                  >
                    <option value={0}>Correct Option: A</option>
                    <option value={1}>Correct Option: B</option>
                    <option value={2}>Correct Option: C</option>
                    <option value={3}>Correct Option: D</option>
                  </select>
                  <input
                    type="text"
                    value={qExp}
                    onChange={(e) => setQExp(e.target.value)}
                    placeholder="Answer explanation"
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 py-2.5 text-xs font-semibold text-white"
                  >
                    Publish Campus Quiz
                  </button>
                </form>
              </GlassCard>

              <GlassCard tilt={false} className="space-y-3 p-6 lg:col-span-7">
                <h2 className="font-display text-base font-bold text-white">
                  Managed Campus Quizzes
                </h2>
                {data.campusQuizzes.map((cq) => (
                  <div
                    key={cq.id}
                    className="glass-subcard flex items-center justify-between rounded-xl p-4"
                  >
                    <div>
                      <div className="text-sm font-bold text-white">{cq.title}</div>
                      <div className="text-xs text-slate-400">
                        {cq.subject} · {cq.difficulty} · {cq.questions.length} question(s)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteCampusQuiz(cq.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </GlassCard>
            </div>
          )}

          {/* USAGE LOGS TAB */}
          {tab === 'logs' && (
            <GlassCard tilt={false} className="p-6">
              <h2 className="font-display mb-4 text-base font-bold text-white">
                Recent Platform Activity Logs
              </h2>
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {data.usageLogs.map((log) => (
                  <div
                    key={log.id}
                    className="glass-subcard flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-white">{log.userName}</span>{' '}
                      <span className="text-slate-400">({log.module})</span> —{' '}
                      <span className="text-slate-200">{log.action}</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400">
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}
        </>
      )}
    </div>
  );
};
