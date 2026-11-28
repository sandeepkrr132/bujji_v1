import { AlertCircle, AlertTriangle, Info, RotateCcw, X } from 'lucide-react';
import type { AppFeedback } from '../types/bujji';

interface ErrorBannerProps {
  feedback: AppFeedback;
  onDismiss: () => void;
  onRetryVoice?: () => void;
}

export function ErrorBanner({ feedback, onDismiss, onRetryVoice }: ErrorBannerProps) {
  const styles =
    feedback.severity === 'error'
      ? 'bg-red-50 border-red-300 text-red-950'
      : feedback.severity === 'warning'
        ? 'bg-amber-50 border-amber-300 text-amber-950'
        : 'bg-blue-50 border-blue-300 text-blue-950';

  const labelText =
    feedback.severity === 'error'
      ? 'సమస్య / Attention'
      : feedback.severity === 'warning'
        ? 'గమనిక / Notice'
        : 'సమాచారం / Info';

  const Icon =
    feedback.severity === 'error'
      ? AlertCircle
      : feedback.severity === 'warning'
        ? AlertTriangle
        : Info;

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`rounded-2xl border p-4 sm:p-5 ${styles}`}
    >
      <div className="flex items-start gap-3">
        <Icon className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold tracking-wide text-slate-700 mb-1">
            {labelText}
          </p>
          <p className="text-lg sm:text-xl font-semibold leading-snug">
            {feedback.teluguMessage}
          </p>
          <p className="text-sm sm:text-base mt-1 opacity-85 leading-snug">
            {feedback.englishMessage}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            {feedback.canRetryVoice && onRetryVoice && (
              <button
                type="button"
                onClick={onRetryVoice}
                aria-label="మళ్ళీ ప్రయత్నించండి, వాయిస్ మైక్ ప్రారంభించండి (Retry voice command)"
                className="min-h-[48px] px-4 py-2 rounded-xl bg-slate-900 text-white text-base font-semibold inline-flex items-center gap-2 hover:bg-slate-800 active:scale-[0.98] transition-transform cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>మళ్ళీ ప్రయత్నించండి · Retry</span>
              </button>
            )}
            <button
              type="button"
              onClick={onDismiss}
              aria-label="సందేశం మూసివేయండి (Dismiss alert)"
              className="min-h-[48px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-base font-semibold inline-flex items-center gap-2 hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              <span>సరే · Close</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
