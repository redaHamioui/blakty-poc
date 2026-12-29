import assert from 'node:assert/strict';
import test from 'node:test';
import { ErrorBoundary } from '../src/components/ErrorBoundary.tsx';

test('ErrorBoundary.getDerivedStateFromError captures deliberate throw into fallback state', () => {
  const nextState = ErrorBoundary.getDerivedStateFromError(new Error('deliberate boom'));
  assert.equal(nextState.hasError, true);
  assert.equal(nextState.message, 'deliberate boom');
});

test('ErrorBoundary.componentDidCatch forwards error payload to onReportError', () => {
  let reported: { message: string; stack?: string; route: string } | null = null;
  const origConsoleError = console.error;
  console.error = () => {};
  try {
    const boundary = new ErrorBoundary({
      children: null,
      onReportError: (payload) => {
        reported = payload;
      },
    });
    boundary.componentDidCatch(new Error('render crash'), { componentStack: '\n  at Broken' });
    assert.ok(reported);
    assert.equal((reported as { message: string }).message, 'render crash');
    assert.match((reported as { stack?: string }).stack ?? '', /Broken/);
  } finally {
    console.error = origConsoleError;
  }
});
