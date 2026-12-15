import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bot,
  Briefcase,
  CalendarCheck2,
  FileText,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export const Navbar: React.FC = () => {
  const { user, systemStatus, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = user
    ? [
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/assistant', label: 'AI Study', icon: Bot },
        { to: '/pdf', label: 'PDF Intel', icon: FileText },
        { to: '/quiz', label: 'AI Quiz', icon: HelpCircle },
        { to: '/attendance', label: 'Attendance', icon: CalendarCheck2 },
        { to: '/career', label: 'Career AI', icon: Briefcase },
        ...(user.role === 'admin'
          ? [{ to: '/admin', label: 'Admin', icon: ShieldCheck }]
          : []),
      ]
    : [];

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
      <nav className="glass-panel mx-auto flex max-w-7xl items-center justify-between rounded-2xl px-4 py-2.5 sm:px-6">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-blue-500 to-violet-600 shadow-[0_0_20px_rgba(34,211,238,0.45)] group-hover:scale-105 transition">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="font-display text-sm font-bold tracking-tight text-white sm:text-base">
              AI Campus Intelligence
            </div>
            <div className="text-[10px] font-medium uppercase tracking-widest text-cyan-300/80">
              Rathinam Technical Campus
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        {user ? (
          <div className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                      isActive
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/35 shadow-[0_0_15px_rgba(34,211,238,0.2)]'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </NavLink>
              );
            })}
          </div>
        ) : (
          <div className="hidden items-center gap-6 md:flex">
            <a href="#features" className="text-xs font-medium text-slate-300 hover:text-cyan-300 transition">
              Capabilities
            </a>
            <a href="#architecture" className="text-xs font-medium text-slate-300 hover:text-cyan-300 transition">
              Architecture
            </a>
            <a href="#campus" className="text-xs font-medium text-slate-300 hover:text-cyan-300 transition">
              RTC Immersion
            </a>
          </div>
        )}

        {/* Right Controls */}
        <div className="hidden items-center gap-3 md:flex">
          {systemStatus && (
            <span
              title={
                systemStatus.geminiConfigured
                  ? `Gemini Live (${systemStatus.geminiModel})`
                  : 'Add GEMINI_API_KEY in backend/.env to enable AI'
              }
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                systemStatus.geminiConfigured
                  ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-amber-400/30 bg-amber-500/10 text-amber-200'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  systemStatus.geminiConfigured ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                }`}
              />
              {systemStatus.geminiConfigured ? 'AI Live' : 'AI Key Needed'}
            </span>
          )}

          {user ? (
            <div className="flex items-center gap-2">
              <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-1 text-right">
                <div className="text-xs font-semibold text-white leading-tight">{user.fullName}</div>
                <div className="font-mono text-[10px] text-cyan-300">
                  {user.registerNumber} · {user.role.toUpperCase()}
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-300 hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-200 transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/auth?mode=login"
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 transition"
              >
                Sign In
              </Link>
              <Link
                to="/auth?mode=register"
                className="rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 px-4 py-1.5 text-xs font-semibold text-white shadow-[0_0_20px_rgba(34,211,238,0.35)] hover:brightness-110 transition"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 p-2 text-slate-200 lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="glass-panel mx-auto mt-2 max-w-7xl rounded-2xl p-4 lg:hidden">
          {user ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="text-sm font-semibold text-white">{user.fullName}</div>
                <div className="font-mono text-xs text-cyan-300">
                  {user.registerNumber} · {user.role.toUpperCase()}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                          isActive
                            ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/35'
                            : 'bg-white/5 text-slate-300'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </NavLink>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-400/30 bg-rose-500/15 py-2.5 text-xs font-semibold text-rose-200"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <a
                href="#features"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/5"
              >
                Capabilities
              </a>
              <Link
                to="/auth?mode=login"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-center text-sm font-semibold text-white"
              >
                Sign In
              </Link>
              <Link
                to="/auth?mode=register"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 px-3 py-2.5 text-center text-sm font-semibold text-white"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
