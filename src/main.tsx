import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary, reportClientError } from './components/ErrorBoundary.tsx';
import './index.css';

// Register Maps JS auth/quota listeners for graceful quota banner fallback
(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};
const origError = console.error;
console.error = (...args: unknown[]) => {
  origError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

window.addEventListener('error', (event) => {
  reportClientError({
    message: event.message || 'Uncaught window error',
    stack: event.error instanceof Error ? event.error.stack : undefined,
    route: window.location.pathname,
  });
});

window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason;
  reportClientError({
    message: reason instanceof Error ? reason.message : String(reason ?? 'Unhandled promise rejection'),
    stack: reason instanceof Error ? reason.stack : undefined,
    route: window.location.pathname,
  });
});

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
