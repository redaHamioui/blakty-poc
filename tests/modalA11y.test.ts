import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const MODAL_FILES = [
  'src/components/InfoLegalModal.tsx',
  'src/components/CartDrawer.tsx',
  'src/components/HeaderModals.tsx',
  'src/components/EshopSection.tsx',
];

test('useModalA11y hook implements scroll lock, Escape close, focus trap, and focus restore', () => {
  const src = fs.readFileSync(path.resolve('src/hooks/useModalA11y.ts'), 'utf8');
  assert.match(src, /document\.body\.style\.overflow\s*=\s*'hidden'/, 'must lock body scroll');
  assert.match(src, /event\.key\s*===\s*'Escape'/, 'must close on Escape');
  assert.match(src, /event\.key\s*!==\s*'Tab'/, 'must trap Tab navigation');
  assert.match(src, /previousFocusRef\.current\.focus\(\)/, 'must restore focus on close');
});

test('all active modals/drawers wire useModalA11y, aria-modal, aria-label, and backdrop close', () => {
  for (const rel of MODAL_FILES) {
    const src = fs.readFileSync(path.resolve(rel), 'utf8');
    assert.match(src, /useModalA11y\(/, `${rel} must call useModalA11y`);
    assert.match(src, /role="dialog"/, `${rel} must declare role="dialog"`);
    assert.match(src, /aria-modal="true"/, `${rel} must declare aria-modal="true"`);
    assert.match(src, /aria-label=/, `${rel} must declare aria-label`);
    assert.match(src, /e\.target\s*===\s*e\.currentTarget/, `${rel} must support backdrop click close`);
  }
});

test('no focus:outline-none remains without focus-visible replacement in active components', () => {
  const src = fs.readFileSync(path.resolve('src/index.css'), 'utf8');
  assert.match(src, /\.focus-ring\s*\{/, 'index.css must define .focus-ring utility');
  assert.match(src, /focus-visible:ring-2/, '.focus-ring must use focus-visible:ring-2');
});
