import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bot,
  BrainCircuit,
  Briefcase,
  CalendarCheck2,
  Cpu,
  FileText,
  GraduationCap,
  HelpCircle,
  Lock,
  Mic,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { GlassCard } from '../components/GlassCard';
import { NeuralOrbCanvas } from '../components/ThreeScene';

const FEATURES = [
  {
    icon: Bot,
    title: 'AI Study Assistant',
    desc: 'Conversational engineering tutor with step-by-step derivations, clean code examples, chat memory, and voice read-aloud.',
    accent: 'from-cyan-400 to-blue-500',
    path: '/assistant',
  },
  {
    icon: FileText,
    title: 'PDF Intelligence',
    desc: 'Upload lecture slides or textbooks to extract chapter summaries, key concepts, definitions, revision questions, and document Q&A.',
    accent: 'from-blue-400 to-indigo-500',
    path: '/pdf',
  },
  {
    icon: HelpCircle,
    title: 'AI Quiz Generator',
    desc: 'Generate adaptive MCQs from any engineering subject or uploaded PDF with countdown timers, instant scoring, and explanations.',
    accent: 'from-violet-400 to-purple-500',
    path: '/quiz',
  },
  {
    icon: CalendarCheck2,
    title: 'Smart Attendance Tracker',
    desc: 'Track subject-wise attendance, calculate exact classes needed to reach 75%+, and clearly separate manual logs from verified ERP data.',
    accent: 'from-emerald-400 to-cyan-500',
    path: '/attendance',
  },
  {
    icon: Briefcase,
    title: 'AI Career Architect',
    desc: 'Transparent skill assessment, role matching, skill-gap heatmaps, phased learning roadmaps, project ideas, and resume feedback.',
    accent: 'from-fuchsia-400 to-violet-500',
    path: '/career',
  },
  {
    icon: Mic,
    title: '3D Voice AI Companion',
    desc: 'Hands-free floating neural orb with speech-to-text capture, spoken answers, replay, mute, and seamless text fallback.',
    accent: 'from-cyan-400 to-violet-500',
    path: '/assistant',
  },
];

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const [cursorSpot, setCursorSpot] = useState({ x: 50, y: 25 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setCursorSpot({
      x: ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100,
      y: ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100,
    });
  };

  return (
    <div onMouseMove={handleMouseMove} className="relative overflow-hidden">
      {/* Interactive mouse-following lighting */}
      <div
        className="pointer-events-none fixed inset-0 -z-10 transition-opacity duration-300"
        style={{
          background: `radial-gradient(650px circle at ${cursorSpot.x}% ${cursorSpot.y}%, rgba(34, 211, 238, 0.11), rgba(139, 92, 246, 0.06) 40%, transparent 70%)`,
        }}
      />

      {/* HERO SECTION */}
      <section className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-7 lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-cyan-200 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              RATHINAM TECHNICAL CAMPUS · AI IMMERSION PLATFORM
            </div>

            <div className="space-y-4">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-violet-300">
                Your Campus. Your Learning. Your AI.
              </p>
              <h1 className="font-display text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-6xl">
                <span className="bg-gradient-to-r from-white via-cyan-100 to-violet-200 bg-clip-text text-transparent">
                  THE FUTURE OF LEARNING STARTS HERE.
                </span>
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                An intelligent AI companion designed to transform the way students learn, prepare
                and grow.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Link
                to={user ? '/assistant' : '/auth?mode=login'}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_32px_rgba(34,211,238,0.4)] hover:brightness-110 transition"
              >
                <Bot className="h-4 w-4" />
                Explore AI Assistant
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                to={user ? '/dashboard' : '/auth?mode=register'}
                className="glass-card inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-semibold text-slate-100 hover:border-cyan-400/40 hover:text-cyan-200 transition"
              >
                <GraduationCap className="h-4 w-4 text-cyan-300" />
                {user ? 'Open Dashboard' : 'Get Started'}
              </Link>
            </div>

            {/* Floating Glass Info Pills */}
            <div className="grid grid-cols-1 gap-3 pt-4 sm:grid-cols-3">
              <GlassCard className="p-4" tilt>
                <div className="text-xs font-medium text-slate-400">AI Core Engine</div>
                <div className="font-display mt-1 text-base font-bold text-cyan-300">
                  Gemini Neural API
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">Zero hardcoded replies</div>
              </GlassCard>

              <GlassCard className="p-4" tilt>
                <div className="text-xs font-medium text-slate-400">PDF & Quiz Lab</div>
                <div className="font-display mt-1 text-base font-bold text-violet-300">
                  PDF.js + Adaptive MCQ
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">Instant notes & exams</div>
              </GlassCard>

              <GlassCard className="p-4" tilt>
                <div className="text-xs font-medium text-slate-400">Role Security</div>
                <div className="font-display mt-1 text-base font-bold text-emerald-300">
                  Student & Admin Auth
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">Protected campus routes</div>
              </GlassCard>
            </div>
          </motion.div>

          {/* 3D Animated AI Neural Orb + Floating Glass Cards */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7 }}
            className="relative lg:col-span-5"
          >
            <div className="glass-panel glow-border relative mx-auto flex aspect-square max-w-[440px] items-center justify-center rounded-[2.2rem] p-4">
              <div className="cyber-grid absolute inset-0 rounded-[2.2rem] opacity-60" />
              <NeuralOrbCanvas size="hero" className="h-full w-full" />

              {/* Floating Overlay Glass Cards */}
              <motion.div
                animate={{ y: [0, -7, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="glass-card absolute left-4 top-5 rounded-2xl px-3.5 py-2.5 shadow-xl"
              >
                <div className="flex items-center gap-2">
                  <BrainCircuit className="h-4 w-4 text-cyan-300" />
                  <div>
                    <div className="text-[11px] font-semibold text-white">Neural Tutor Active</div>
                    <div className="font-mono text-[10px] text-cyan-300">Step-by-step reasoning</div>
                  </div>
                </div>
              </motion.div>

              <motion.div
                animate={{ y: [0, 8, 0] }}
                transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
                className="glass-card absolute bottom-5 right-4 rounded-2xl px-3.5 py-2.5 shadow-xl"
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-violet-300" />
                  <div>
                    <div className="text-[11px] font-semibold text-white">RTC2026BAI558</div>
                    <div className="font-mono text-[10px] text-violet-300">Verified Student OS</div>
                  </div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FEATURES GRID */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-cyan-400">
              6 Integrated AI Modules
            </p>
            <h2 className="font-display mt-1 text-3xl font-bold text-white sm:text-4xl">
              An AI Operating System Built for Campus Life
            </h2>
          </div>
          <p className="max-w-md text-sm text-slate-400">
            Every module connects to persistent backend storage and live Gemini intelligence—zero
            mocked placeholders.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <GlassCard key={f.title} glow className="flex h-full flex-col justify-between p-6">
                <div>
                  <div
                    className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${f.accent} text-white shadow-lg`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-white">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{f.desc}</p>
                </div>
                <div className="mt-5 pt-3 border-t border-white/10">
                  <Link
                    to={user ? f.path : '/auth?mode=register'}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 transition"
                  >
                    {user ? 'Launch Module' : 'Sign up to access'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* ARCHITECTURE & SECURITY */}
      <section id="architecture" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <GlassCard glow tilt={false} className="p-6 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-200">
                <Lock className="h-3.5 w-3.5" />
                Zero-Trust Backend Proxy & Persistence
              </div>
              <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                Silicon Valley Architecture. Campus-Ready Security.
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                All Gemini AI calls, PDF text extraction, quiz scoring, and career analyses execute
                on a hardened Node.js + Express backend. API keys never touch the browser, student
                and admin roles are strictly enforced on every endpoint, and your chats, PDFs,
                quizzes, and attendance logs persist across sessions.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              {[
                { label: 'Frontend Core', val: 'React + TS + Tailwind' },
                { label: '3D & Motion', val: 'Three.js + Framer Motion' },
                { label: 'AI Intelligence', val: 'Gemini API (Server-Side)' },
                { label: 'Auth & Database', val: 'Firebase / Persisted Store' },
              ].map((item) => (
                <div key={item.label} className="glass-subcard rounded-2xl p-4">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <Cpu className="h-3.5 w-3.5 text-cyan-400" />
                    {item.label}
                  </div>
                  <div className="font-display mt-1.5 text-sm font-semibold text-white">
                    {item.val}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </GlassCard>
      </section>

      {/* CAMPUS FOOTER */}
      <footer id="campus" className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6">
        <div className="glass-subcard flex flex-col items-center justify-between gap-4 rounded-2xl px-6 py-5 text-center sm:flex-row sm:text-left">
          <div>
            <div className="font-display text-sm font-bold text-white">
              AI Campus Intelligence · Rathinam Technical Campus
            </div>
            <div className="text-xs text-slate-400">
              AI Immersion Project · Your Campus. Your Learning. Your AI.
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/auth?mode=login"
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 transition"
            >
              Student / Admin Login
            </Link>
            <Link
              to="/auth?mode=register"
              className="rounded-xl bg-cyan-500/20 border border-cyan-400/35 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/30 transition"
            >
              Create Account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
