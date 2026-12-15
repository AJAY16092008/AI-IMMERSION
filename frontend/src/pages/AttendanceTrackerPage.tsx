import React, { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  CalendarCheck2,
  CheckCircle2,
  PlusCircle,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import type { AttendanceRecord } from '../types';
import { GlassCard } from '../components/GlassCard';
import { CampusLoader, EmptyState, ErrorBanner } from '../components/LoadingAndError';

interface AttendanceSummary {
  overallAttended: number;
  overallTotal: number;
  targetPercentage: number;
  percentage: number;
  status: string;
  classesNeeded: number;
  skippableClasses: number;
  disclaimer: string;
}

export const AttendanceTrackerPage: React.FC = () => {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [subjectCode, setSubjectCode] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [attendedClasses, setAttendedClasses] = useState('');
  const [totalClasses, setTotalClasses] = useState('');
  const [targetPercentage, setTargetPercentage] = useState('75');

  const loadAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ records: AttendanceRecord[]; summary: AttendanceSummary }>(
        '/attendance'
      );
      setRecords(res.records);
      setSummary(res.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load attendance data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAttendance();
  }, [loadAttendance]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const attended = Number(attendedClasses);
    const total = Number(totalClasses);
    const target = Number(targetPercentage);

    if (!subjectName.trim()) {
      setError('Subject name is required.');
      return;
    }
    if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(attended) || attended < 0) {
      setError('Total classes must be greater than 0 and attended classes cannot be negative.');
      return;
    }
    if (attended > total) {
      setError('Attended classes cannot exceed total classes.');
      return;
    }

    setSaving(true);
    try {
      await apiRequest('/attendance', {
        method: 'POST',
        body: JSON.stringify({
          subjectCode: subjectCode.trim(),
          subjectName: subjectName.trim(),
          attendedClasses: attended,
          totalClasses: total,
          targetPercentage: target,
        }),
      });
      setSubjectCode('');
      setSubjectName('');
      setAttendedClasses('');
      setTotalClasses('');
      await loadAttendance();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save attendance entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAdjust = async (rec: AttendanceRecord, deltaAttended: number, deltaTotal: number) => {
    try {
      await apiRequest('/attendance', {
        method: 'POST',
        body: JSON.stringify({
          id: rec.id,
          subjectCode: rec.subjectCode,
          subjectName: rec.subjectName,
          attendedClasses: rec.attendedClasses + deltaAttended,
          totalClasses: rec.totalClasses + deltaTotal,
          targetPercentage: rec.targetPercentage,
        }),
      });
      await loadAttendance();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update attendance.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/attendance/${id}`, { method: 'DELETE' });
      await loadAttendance();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete entry.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Explicit Manual vs Institutional Transparency Notice */}
      <GlassCard tilt={false} className="border-amber-400/30 bg-amber-950/20 p-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
          <div className="text-xs leading-relaxed text-amber-100/90">
            <span className="font-bold text-amber-200">
              Data Source Transparency (Self-Tracked vs Institutional ERP):
            </span>{' '}
            Records below are labeled{' '}
            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[11px] text-amber-200">
              MANUAL STUDENT ENTRY
            </span>{' '}
            and help you forecast class requirements. Official attendance eligibility is governed by
            verified Rathinam Technical Campus ERP records.
          </div>
        </div>
      </GlassCard>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {/* Summary KPI Row */}
      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <GlassCard className="p-5">
            <div className="text-xs text-slate-400">Overall Self-Tracked %</div>
            <div className="font-display mt-1 text-3xl font-bold text-cyan-300">
              {summary.overallTotal > 0 ? `${summary.percentage}%` : '--'}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              {summary.overallAttended} / {summary.overallTotal} classes attended
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="text-xs text-slate-400">Attendance Status</div>
            <div
              className={`font-display mt-1 text-2xl font-bold ${
                summary.status === 'Safe'
                  ? 'text-emerald-300'
                  : summary.status === 'Borderline'
                    ? 'text-amber-300'
                    : summary.status === 'Critical'
                      ? 'text-rose-300'
                      : 'text-slate-300'
              }`}
            >
              {summary.status}
            </div>
            <div className="mt-1 text-xs text-slate-400">Target threshold: {summary.targetPercentage}%</div>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="text-xs text-slate-400">Classes Needed for Target</div>
            <div className="font-display mt-1 text-3xl font-bold text-violet-300">
              {summary.classesNeeded === -1 ? 'N/A' : summary.classesNeeded}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Consecutive classes to reach {summary.targetPercentage}%
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="text-xs text-slate-400">Safe Buffer Margin</div>
            <div className="font-display mt-1 text-3xl font-bold text-emerald-300">
              {summary.skippableClasses}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Classes you can miss while staying ≥ {summary.targetPercentage}%
            </div>
          </GlassCard>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Add Subject Attendance Form */}
        <GlassCard glow tilt={false} className="p-6 lg:col-span-4">
          <div className="flex items-center gap-2.5">
            <PlusCircle className="h-5 w-5 text-cyan-300" />
            <h1 className="font-display text-lg font-bold text-white">Log Subject Attendance</h1>
          </div>

          <form onSubmit={handleSave} className="mt-4 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Subject Code (Optional)
              </label>
              <input
                type="text"
                value={subjectCode}
                onChange={(e) => setSubjectCode(e.target.value.toUpperCase())}
                placeholder="e.g., AD3491"
                className="glass-input w-full rounded-xl px-3 py-2 text-xs font-mono uppercase"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Subject Name *
              </label>
              <input
                type="text"
                required
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="e.g., Fundamentals of Data Science"
                className="glass-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Attended Classes *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={attendedClasses}
                  onChange={(e) => setAttendedClasses(e.target.value)}
                  placeholder="32"
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Total Classes *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={totalClasses}
                  onChange={(e) => setTotalClasses(e.target.value)}
                  placeholder="40"
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Target Percentage (%)
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={targetPercentage}
                onChange={(e) => setTargetPercentage(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 py-2.5 text-xs font-semibold text-white shadow-lg hover:brightness-110 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Subject Attendance'}
            </button>
          </form>
        </GlassCard>

        {/* Chart + Subject Cards */}
        <div className="space-y-6 lg:col-span-8">
          {records.length > 0 && (
            <GlassCard tilt={false} className="p-6">
              <h2 className="font-display mb-4 text-base font-bold text-white">
                Subject-Wise Attendance vs Target
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={records.map((r) => ({
                      name: r.subjectCode || r.subjectName.slice(0, 12),
                      percentage: r.metrics.percentage,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#070b1e',
                        border: '1px solid rgba(34,211,238,0.35)',
                        borderRadius: '12px',
                        color: '#f8fafc',
                      }}
                    />
                    <ReferenceLine y={75} stroke="#f59e0b" strokeDasharray="4 4" />
                    <Bar dataKey="percentage" fill="#22d3ee" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>
          )}

          {loading ? (
            <CampusLoader label="Loading attendance records..." />
          ) : records.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck2 className="h-6 w-6" />}
              title="No Subjects Logged Yet"
              description="Add your attended and total classes on the left to calculate your exact percentage and required classes."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {records.map((rec) => (
                <GlassCard key={rec.id} className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="rounded bg-amber-500/15 border border-amber-400/25 px-2 py-0.5 font-mono text-[10px] text-amber-200">
                        Manual Entry
                      </span>
                      <h3 className="font-display mt-1.5 text-base font-bold text-white">
                        {rec.subjectCode ? `${rec.subjectCode} · ` : ''}
                        {rec.subjectName}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDelete(rec.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4 flex items-end justify-between">
                    <div>
                      <div className="font-display text-3xl font-bold text-cyan-300">
                        {rec.metrics.percentage}%
                      </div>
                      <div className="text-xs text-slate-400">
                        {rec.attendedClasses} / {rec.totalClasses} classes · Target{' '}
                        {rec.targetPercentage}%
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                        rec.metrics.status === 'Safe'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                          : rec.metrics.status === 'Borderline'
                            ? 'bg-amber-500/15 text-amber-200 border border-amber-400/30'
                            : 'bg-rose-500/15 text-rose-200 border border-rose-400/30'
                      }`}
                    >
                      {rec.metrics.status === 'Safe' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5" />
                      )}
                      {rec.metrics.status}
                    </span>
                  </div>

                  <div className="mt-3 rounded-xl bg-white/5 p-2.5 text-xs text-slate-300">
                    {rec.metrics.classesNeeded > 0 ? (
                      <span>
                        Attend <strong className="text-cyan-300">{rec.metrics.classesNeeded}</strong>{' '}
                        more consecutive {rec.metrics.classesNeeded === 1 ? 'class' : 'classes'} to
                        reach {rec.targetPercentage}%.
                      </span>
                    ) : rec.metrics.classesNeeded === -1 ? (
                      <span className="text-rose-300">
                        100% target is mathematically unreachable after an absence.
                      </span>
                    ) : (
                      <span>
                        On track! You can miss up to{' '}
                        <strong className="text-emerald-300">{rec.metrics.skippableClasses}</strong>{' '}
                        {rec.metrics.skippableClasses === 1 ? 'class' : 'classes'} and stay above{' '}
                        {rec.targetPercentage}%.
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => void handleQuickAdjust(rec, 1, 1)}
                      className="flex-1 rounded-xl border border-emerald-400/30 bg-emerald-500/15 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                    >
                      +1 Present
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleQuickAdjust(rec, 0, 1)}
                      className="flex-1 rounded-xl border border-rose-400/30 bg-rose-500/15 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25"
                    >
                      +1 Absent
                    </button>
                  </div>
                </GlassCard>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
