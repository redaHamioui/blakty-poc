import { AlertCircle, RefreshCw } from 'lucide-react';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({
  title = 'Impossible de charger les données',
  message,
  onRetry,
  retryLabel = 'Réessayer',
  className = '',
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={`p-4 rounded-xl border border-burgundy/40 bg-burgundy/10 dark:bg-burgundy/20 text-burgundy dark:text-alert-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${className}`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0 space-y-0.5">
          <p className="text-xs font-bold">{title}</p>
          <p className="text-xs opacity-90 break-words">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="min-h-[44px] px-4 rounded-lg border border-burgundy/50 bg-white dark:bg-walnut-surface text-burgundy dark:text-ivory text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 hover:bg-ivory dark:hover:bg-walnut focus-ring"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
}
