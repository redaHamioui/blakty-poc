/**
 * React ErrorBoundary catching render crashes with a branded Moroccan-plate fallback UI.
 */
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  onReportError?: (payload: { message: string; stack?: string; route: string }) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export function reportClientError(payload: {
  message: string;
  stack?: string;
  route: string;
}): void {
  if (typeof fetch !== 'function') return;
  void fetch('/api/errors', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {
    // Best-effort telemetry; never throw inside error handler
  });
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Erreur inattendue de rendu.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ErrorBoundary caught render error:', error, info.componentStack);
    const route = typeof window !== 'undefined' ? window.location.pathname : '/';
    const payload = {
      message: error?.message || 'Unknown render error',
      stack: [error?.stack, info.componentStack].filter(Boolean).join('\n'),
      route,
    };
    if (this.props.onReportError) {
      this.props.onReportError(payload);
    } else if (import.meta.env?.PROD) {
      reportClientError(payload);
    }
  }

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-ivory text-charcoal flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border-2 border-charcoal bg-white p-6 shadow-md space-y-4 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-charcoal bg-sand text-xs font-mono font-bold tracking-wider">
            <span>BLAKTY</span>
            <span>|</span>
            <span className="text-burgundy">MA</span>
          </div>
          <h1 className="text-xl font-bold text-charcoal">
            Une erreur d’affichage est survenue
          </h1>
          <p className="text-sm text-stone">
            L’atelier numérique a rencontré un incident temporaire. Vos données locales restent intactes.
          </p>
          <p className="text-xs font-mono text-burgundy bg-sand/70 rounded px-3 py-2 break-words">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full h-11 rounded-xl bg-burgundy text-white text-sm font-semibold hover:bg-burgundy-dark transition-colors"
          >
            Recharger la page
          </button>
        </div>
      </div>
    );
  }
}
