import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck, Sparkles, User, Hash } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { GlassCard } from '../components/GlassCard';
import { ErrorBanner } from '../components/LoadingAndError';
import type { UserRole } from '../types';

export const AuthPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);

  const { user, login, register, systemStatus } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [registerNumber, setRegisterNumber] = useState('');
  const [department, setDepartment] = useState('B.Tech AI & Data Science');
  const [year, setYear] = useState('II Year');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole>('student');
  const [adminInviteCode, setAdminInviteCode] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (paramMode === 'register' || paramMode === 'login') {
      setMode(paramMode);
    }
  }, [searchParams]);

  useEffect(() => {
    if (user) {
      navigate(user.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    }
  }, [user, navigate]);

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setError(null);
    setSearchParams({ mode: nextMode });
  };

  const validateAndSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid college email address.');
      return;
    }

    if (password.length < (mode === 'register' ? 8 : 1)) {
      setError(
        mode === 'register'
          ? 'Password must be at least 8 characters long.'
          : 'Please enter your password.'
      );
      return;
    }

    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        setError('Please enter your Full Name (at least 2 characters).');
        return;
      }
      const cleanReg = registerNumber.trim().toUpperCase();
      if (!/^[A-Z0-9-]{6,24}$/.test(cleanReg)) {
        setError(
          'Register Number must be 6–24 alphanumeric characters (Example: RTC2026BAI558).'
        );
        return;
      }
      if (role === 'admin' && !adminInviteCode.trim()) {
        setError('Admin Invite Code is required to create an administrator account.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const loggedIn = await login(trimmedEmail, password);
        navigate(loggedIn.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
      } else {
        const created = await register({
          fullName: fullName.trim(),
          email: trimmedEmail,
          registerNumber: registerNumber.trim().toUpperCase(),
          password,
          department,
          year,
          role,
          adminInviteCode: role === 'admin' ? adminInviteCode.trim() : undefined,
        });
        navigate(created.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-5.5rem)] max-w-6xl items-center justify-center px-4 py-10 sm:px-6">
      <div className="grid w-full items-center gap-8 lg:grid-cols-12">
        {/* Left Context Panel */}
        <div className="hidden space-y-5 lg:col-span-5 lg:block">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-semibold text-cyan-200">
            <Sparkles className="h-3.5 w-3.5" />
            Rathinam Technical Campus
          </div>
          <h1 className="font-display text-3xl font-bold leading-tight text-white">
            Secure Campus Identity & AI Workspace
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Access your personalized AI Study Assistant, PDF Intelligence Lab, Adaptive Quizzes,
            Attendance Analytics, and Career Architect with persistent role-protected storage.
          </p>

          <GlassCard tilt={false} className="space-y-3 p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
              <ShieldCheck className="h-4 w-4" />
              Authentication & Persistence Status
            </div>
            <div className="space-y-1.5 text-xs text-slate-300">
              <div className="flex justify-between">
                <span className="text-slate-400">Storage Engine:</span>
                <span className="font-mono text-white">
                  {systemStatus?.storageMode === 'firebase'
                    ? 'Firebase Auth & Firestore'
                    : 'Local Persisted Store + JWT'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Example Reg No:</span>
                <span className="font-mono text-cyan-300">RTC2026BAI558</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Role Enforcement:</span>
                <span className="font-mono text-emerald-300">Student / Admin RBAC</span>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Auth Glass Form */}
        <div className="lg:col-span-7">
          <GlassCard glow tilt={false} className="p-6 sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/5 p-1.5">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`flex-1 rounded-xl py-2.5 text-xs font-semibold transition ${
                  mode === 'login'
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`flex-1 rounded-xl py-2.5 text-xs font-semibold transition ${
                  mode === 'register'
                    ? 'bg-gradient-to-r from-cyan-500 to-violet-600 text-white shadow-lg'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Student / Admin Registration
              </button>
            </div>

            {error && (
              <div className="mb-5">
                <ErrorBanner message={error} onDismiss={() => setError(null)} />
              </div>
            )}

            <form onSubmit={validateAndSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-300">
                        Full Name *
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g., Ajay Kumar S"
                          className="glass-input w-full rounded-xl py-2.5 pl-9 pr-3 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-300">
                        Register Number *
                      </label>
                      <div className="relative">
                        <Hash className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={registerNumber}
                          onChange={(e) => setRegisterNumber(e.target.value.toUpperCase())}
                          placeholder="RTC2026BAI558"
                          className="glass-input w-full rounded-xl py-2.5 pl-9 pr-3 font-mono text-sm uppercase"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-300">
                        Department
                      </label>
                      <input
                        type="text"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        placeholder="B.Tech AI & Data Science"
                        className="glass-input w-full rounded-xl px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-300">
                        Academic Year
                      </label>
                      <select
                        value={year}
                        onChange={(e) => setYear(e.target.value)}
                        className="glass-input w-full rounded-xl px-3 py-2.5 text-sm"
                      >
                        <option value="I Year">I Year</option>
                        <option value="II Year">II Year</option>
                        <option value="III Year">III Year</option>
                        <option value="IV Year">IV Year</option>
                        <option value="Faculty / Admin">Faculty / Admin</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  College Email *
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@rathinam.in"
                    className="glass-input w-full rounded-xl py-2.5 pl-9 pr-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Password * {mode === 'register' && <span className="text-slate-400">(min 8 characters)</span>}
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="glass-input w-full rounded-xl py-2.5 pl-9 pr-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-white"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <div className="glass-subcard space-y-3 rounded-xl p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-300">Account Role</span>
                    <div className="flex gap-2">
                      {(['student', 'admin'] as UserRole[]).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setRole(r)}
                          className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize transition ${
                            role === r
                              ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                              : 'bg-white/5 text-slate-400 hover:text-white'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                  {role === 'admin' && (
                    <div>
                      <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-violet-200">
                        <KeyRound className="h-3.5 w-3.5" />
                        Campus Admin Invite Code *
                      </label>
                      <input
                        type="password"
                        required
                        value={adminInviteCode}
                        onChange={(e) => setAdminInviteCode(e.target.value)}
                        placeholder="Enter authorized admin code (default: RTC-ADMIN-2026)"
                        className="glass-input w-full rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 py-3 text-sm font-semibold text-white shadow-[0_0_25px_rgba(34,211,238,0.35)] hover:brightness-110 disabled:opacity-50 transition"
              >
                {submitting
                  ? mode === 'login'
                    ? 'Authenticating...'
                    : 'Creating Campus Account...'
                  : mode === 'login'
                    ? 'Sign In to AI Campus'
                    : 'Register & Launch Workspace'}
              </button>
            </form>
          </GlassCard>
        </div>
      </div>
    </div>
  );
};
