import React from 'react';
import { AlertTriangle, Sparkles } from 'lucide-react';

export const CampusLoader: React.FC<{ label?: string; compact?: boolean }> = ({
  label = 'Synchronizing AI Campus Core...',
  compact = false,
}) => (
  <div
    className={`flex flex-col items-center justify-center gap-3 ${
      compact ? 'py-8' : 'min-h-[320px] py-16'
    }`}
  >
    <div className="relative h-14 w-14">
      <div className="absolute inset-0 animate-spin rounded-full border-2 border-cyan-400/20 border-t-cyan-400" />
      <div
        className="absolute inset-2 animate-spin rounded-full border-2 border-violet-400/20 border-b-violet-400"
        style={{ animationDirection: 'reverse', animationDuration: '1.2s' }}
      />
      <div className="absolute inset-0 flex items-center justify-center text-cyan-300">
        <Sparkles className="h-5 w-5 animate-pulse" />
      </div>
    </div>
    <p className="text-sm font-medium tracking-wide text-slate-300">{label}</p>
  </div>
);

export const ErrorBanner: React.FC<{
  message: string;
  onRetry?: () => void;
  onDismiss?: () => void;
}> = ({ message, onRetry, onDismiss }) => {
  const isGeminiKeyMissing = message.toLowerCase().includes('gemini_api_key');

  return (
    <div className="glass-subcard rounded-xl border border-rose-500/40 bg-rose-950/35 p-4 text-sm text-rose-100">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
        <div className="flex-1 space-y-1.5">
          <p className="font-semibold text-rose-200">
            {isGeminiKeyMissing ? 'Gemini API Key Required' : 'Action Could Not Be Completed'}
          </p>
          <p className="text-rose-100/90 leading-relaxed">{message}</p>
          {isGeminiKeyMissing && (
            <p className="text-xs text-rose-200/80">
              Setup tip: Add <code className="rounded bg-black/40 px-1.5 py-0.5">GEMINI_API_KEY=...</code> inside{' '}
              <code className="rounded bg-black/40 px-1.5 py-0.5">backend/.env</code> and restart the backend server.
            </p>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="rounded-lg border border-rose-400/40 bg-rose-500/20 px-3 py-1 text-xs font-medium text-rose-100 hover:bg-rose-500/30 transition"
              >
                Retry
              </button>
            )}
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300 hover:bg-white/10 transition"
              >
                Dismiss
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="glass-subcard flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 px-6 py-12 text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-300 border border-cyan-400/20">
      {icon}
    </div>
    <h3 className="font-display text-base font-semibold text-white">{title}</h3>
    <p className="mt-1 max-w-md text-sm text-slate-400">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);
