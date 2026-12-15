import React, { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Compass,
  FileCheck2,
  Info,
  Layers,
  Plus,
  Rocket,
  Sparkles,
  X,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import type { CareerReport } from '../types';
import { GlassCard } from '../components/GlassCard';
import { CampusLoader, EmptyState, ErrorBanner } from '../components/LoadingAndError';

const SUGGESTED_SKILLS = [
  'Python',
  'JavaScript / TypeScript',
  'React',
  'Node.js',
  'SQL',
  'Data Structures',
  'Machine Learning',
  'Git & GitHub',
  'Docker',
  'Cloud Basics',
];

export const CareerGuidancePage: React.FC = () => {
  const [reports, setReports] = useState<CareerReport[]>([]);
  const [activeReport, setActiveReport] = useState<CareerReport | null>(null);

  const [skills, setSkills] = useState<string[]>(['Python', 'Data Structures', 'Git & GitHub']);
  const [skillLevels, setSkillLevels] = useState<
    Record<string, 'Beginner' | 'Intermediate' | 'Advanced'>
  >({
    Python: 'Intermediate',
    'Data Structures': 'Beginner',
    'Git & GitHub': 'Beginner',
  });
  const [customSkill, setCustomSkill] = useState('');
  const [targetRole, setTargetRole] = useState('AI / Machine Learning Engineer');
  const [semester, setSemester] = useState('4th Semester');
  const [interestsText, setInterestsText] = useState('Generative AI, Full-Stack Systems, Cloud');
  const [projectsCompleted, setProjectsCompleted] = useState('');
  const [resumeSummary, setResumeSummary] = useState('');

  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ reports: CareerReport[] }>('/career');
      setReports(res.reports);
      if (res.reports.length > 0 && !activeReport) {
        setActiveReport(res.reports[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load career guidance reports.');
    } finally {
      setLoading(false);
    }
  }, [activeReport]);

  useEffect(() => {
    void loadReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addSkill = (name: string) => {
    const clean = name.trim();
    if (!clean || skills.includes(clean)) return;
    setSkills((prev) => [...prev, clean]);
    setSkillLevels((prev) => ({ ...prev, [clean]: 'Beginner' }));
    setCustomSkill('');
  };

  const removeSkill = (name: string) => {
    setSkills((prev) => prev.filter((s) => s !== name));
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (skills.length === 0) {
      setError('Please add at least one current skill.');
      return;
    }
    if (!targetRole.trim()) {
      setError('Please enter your target career role.');
      return;
    }

    setAnalyzing(true);
    try {
      const res = await apiRequest<{ careerReport: CareerReport }>('/career/analyze', {
        method: 'POST',
        body: JSON.stringify({
          currentSkills: skills,
          skillLevels,
          interests: interestsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          targetRole: targetRole.trim(),
          semester,
          projectsCompleted: projectsCompleted.trim(),
          resumeSummary: resumeSummary.trim(),
        }),
      });
      setReports((prev) => [res.careerReport, ...prev]);
      setActiveReport(res.careerReport);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate career assessment.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Skill Assessment Input Form */}
        <GlassCard glow tilt={false} className="p-6 lg:col-span-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-violet-600 text-white">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-white">AI Career Architect</h1>
              <p className="text-xs text-slate-400">
                Transparent skill assessment, roadmaps & internship readiness
              </p>
            </div>
          </div>

          <form onSubmit={handleAnalyze} className="mt-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Target Role *
                </label>
                <input
                  type="text"
                  required
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="glass-input w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Semester</label>
                <input
                  type="text"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="glass-input w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>
            </div>

            {/* Skills & Proficiency */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Your Current Skills & Self-Assessed Levels
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customSkill}
                  onChange={(e) => setCustomSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSkill(customSkill);
                    }
                  }}
                  placeholder="Add skill (e.g., C++, PyTorch)"
                  className="glass-input flex-1 rounded-xl px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => addSkill(customSkill)}
                  className="inline-flex items-center gap-1 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>

              {/* Quick Suggestions */}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SUGGESTED_SKILLS.filter((s) => !skills.includes(s))
                  .slice(0, 6)
                  .map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => addSkill(s)}
                      className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300 hover:border-cyan-400/40 hover:text-cyan-200"
                    >
                      + {s}
                    </button>
                  ))}
              </div>

              {/* Selected Skills */}
              <div className="mt-3 space-y-2 max-h-48 overflow-y-auto pr-1">
                {skills.map((s) => (
                  <div
                    key={s}
                    className="glass-subcard flex items-center justify-between gap-2 rounded-xl px-3 py-2"
                  >
                    <span className="text-xs font-semibold text-white">{s}</span>
                    <div className="flex items-center gap-2">
                      <select
                        value={skillLevels[s] || 'Beginner'}
                        onChange={(e) =>
                          setSkillLevels((prev) => ({
                            ...prev,
                            [s]: e.target.value as 'Beginner' | 'Intermediate' | 'Advanced',
                          }))
                        }
                        className="glass-input rounded-lg px-2 py-1 text-[11px]"
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => removeSkill(s)}
                        className="text-slate-400 hover:text-rose-300"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Interests (comma-separated)
              </label>
              <input
                type="text"
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Projects Completed
              </label>
              <textarea
                rows={2}
                value={projectsCompleted}
                onChange={(e) => setProjectsCompleted(e.target.value)}
                placeholder="Briefly describe projects you've built..."
                className="glass-input w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Resume / Experience Notes
              </label>
              <textarea
                rows={2}
                value={resumeSummary}
                onChange={(e) => setResumeSummary(e.target.value)}
                placeholder="Hackathons, certifications, coursework, or current resume summary..."
                className="glass-input w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={analyzing}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 py-3 text-xs font-semibold text-white shadow-lg hover:brightness-110 disabled:opacity-50"
            >
              {analyzing ? (
                <>
                  <Sparkles className="h-4 w-4 animate-spin" />
                  Building Personalized Career Roadmap...
                </>
              ) : (
                <>
                  <Rocket className="h-4 w-4" />
                  Generate Career Guidance Report
                </>
              )}
            </button>
          </form>
        </GlassCard>

        {/* Report Output */}
        <div className="space-y-5 lg:col-span-7">
          {reports.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {reports.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setActiveReport(r)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    activeReport?.id === r.id
                      ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {r.input.targetRole} ({r.report.readinessScore}%)
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <CampusLoader label="Loading career intelligence..." />
          ) : !activeReport ? (
            <EmptyState
              icon={<Briefcase className="h-6 w-6" />}
              title="Assess Your Career Readiness"
              description="Enter your skills, target role, and projects on the left to receive a transparent AI skill-gap report, phased roadmap, and resume feedback."
            />
          ) : (
            <div className="space-y-5">
              {/* Readiness & Transparency */}
              <GlassCard glow tilt={false} className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-mono uppercase tracking-wider text-cyan-300">
                      Target: {activeReport.input.targetRole}
                    </div>
                    <h2 className="font-display mt-1 text-2xl font-bold text-white">
                      Readiness Score: {activeReport.report.readinessScore}/100
                    </h2>
                  </div>
                  <div className="h-3 w-44 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500"
                      style={{ width: `${activeReport.report.readinessScore}%` }}
                    />
                  </div>
                </div>
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-cyan-400/25 bg-cyan-950/30 p-3.5 text-xs text-cyan-100">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                  <span>{activeReport.report.transparencyNote}</span>
                </div>
              </GlassCard>

              {/* Recommended Roles */}
              <GlassCard tilt={false} className="p-5">
                <h3 className="font-display mb-3 text-base font-bold text-white">
                  Recommended Career Paths
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {activeReport.report.recommendedRoles.map((role, idx) => (
                    <div key={idx} className="glass-subcard rounded-xl p-4">
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm font-bold text-white">{role.title}</span>
                        <span className="rounded-full bg-cyan-500/20 px-2.5 py-0.5 font-mono text-xs text-cyan-200">
                          {role.matchPercentage}% match
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-slate-300">{role.whyItFits}</p>
                      <div className="mt-2 font-mono text-[11px] text-emerald-300">
                        Entry Range (India): {role.salaryRangeIndia}
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>

              {/* Skill Gap Analysis */}
              <GlassCard tilt={false} className="p-5">
                <h3 className="font-display mb-3 text-base font-bold text-white">
                  Skill Gap Analysis
                </h3>
                <div className="space-y-2.5">
                  {activeReport.report.skillGapAnalysis.map((gap, idx) => (
                    <div key={idx} className="glass-subcard rounded-xl p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white">{gap.skill}</span>
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="rounded bg-white/10 px-2 py-0.5 text-slate-300">
                            {gap.currentLevel} → {gap.requiredLevel}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 font-semibold ${
                              gap.priority === 'High'
                                ? 'bg-rose-500/20 text-rose-200'
                                : gap.priority === 'Medium'
                                  ? 'bg-amber-500/20 text-amber-200'
                                  : 'bg-emerald-500/20 text-emerald-200'
                            }`}
                          >
                            {gap.priority} Priority
                          </span>
                        </div>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-300">{gap.actionStep}</p>
                    </div>
                  ))}
                </div>
              </GlassCard>

              {/* Learning Roadmap */}
              <GlassCard tilt={false} className="p-5">
                <div className="mb-3 flex items-center gap-2">
                  <Layers className="h-4 w-4 text-violet-300" />
                  <h3 className="font-display text-base font-bold text-white">
                    Phased Learning Roadmap
                  </h3>
                </div>
                <div className="space-y-3">
                  {activeReport.report.learningRoadmap.map((phase, idx) => (
                    <div key={idx} className="glass-subcard rounded-xl p-4">
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm font-bold text-cyan-300">
                          {phase.phase}
                        </span>
                        <span className="font-mono text-xs text-slate-400">{phase.duration}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {phase.focusAreas.map((fa, i) => (
                          <span
                            key={i}
                            className="rounded-lg bg-violet-500/15 border border-violet-400/25 px-2.5 py-0.5 text-[11px] text-violet-200"
                          >
                            {fa}
                          </span>
                        ))}
                      </div>
                      <ul className="mt-2.5 space-y-1 text-xs text-slate-300">
                        {phase.milestones.map((m, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            <span>{m}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </GlassCard>

              {/* Project Ideas + Internship & Resume */}
              <div className="grid gap-5 sm:grid-cols-2">
                <GlassCard tilt={false} className="p-5">
                  <h3 className="font-display mb-3 text-base font-bold text-white">
                    Portfolio Project Ideas
                  </h3>
                  <div className="space-y-3">
                    {activeReport.report.projectSuggestions.map((proj, idx) => (
                      <div key={idx} className="glass-subcard rounded-xl p-3.5">
                        <div className="text-sm font-semibold text-white">{proj.title}</div>
                        <div className="mt-1 text-[11px] text-cyan-300">
                          {proj.techStack.join(' · ')}
                        </div>
                        <p className="mt-1.5 text-xs text-slate-300">{proj.impact}</p>
                      </div>
                    ))}
                  </div>
                </GlassCard>

                <GlassCard tilt={false} className="space-y-4 p-5">
                  <div>
                    <h3 className="font-display mb-2 text-base font-bold text-white">
                      Internship Preparation
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {activeReport.report.internshipPrep.map((tip, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="border-t border-white/10 pt-3">
                    <div className="mb-2 flex items-center gap-1.5">
                      <FileCheck2 className="h-4 w-4 text-emerald-300" />
                      <h3 className="font-display text-base font-bold text-white">
                        Resume Improvements
                      </h3>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {activeReport.report.resumeImprovements.map((tip, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </GlassCard>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
