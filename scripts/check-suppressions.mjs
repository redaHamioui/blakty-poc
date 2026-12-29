/**
 * Regression guardrail: blocks unlinked @ts-ignore/@ts-expect-error, bare `any` in src/ & server/,
 * and new unlinked TODO/FIXME comments not tracked in docs/TECHNICAL_DEBT.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceExtensions = new Set(['.ts', '.tsx', '.js', '.jsx', '.mts', '.cts']);
const violations = [];

function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', 'dist', 'dist-server', '.blakty-data'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (sourceExtensions.has(path.extname(entry.name))) acc.push(full);
  }
  return acc;
}

const techDebtPath = path.join(root, 'docs', 'TECHNICAL_DEBT.md');
const techDebtText = fs.existsSync(techDebtPath) ? fs.readFileSync(techDebtPath, 'utf8') : '';

const linkedIssuePattern = /(?:#\d+|https?:\/\/|Phase-\d+|TODO_LEGAL|TODO_VERIFY|TODO_USER)/i;

for (const area of ['src', 'server', 'packages', 'tests']) {
  for (const filePath of walk(path.join(root, area))) {
    const rel = path.relative(root, filePath).split(path.sep).join('/');
    const lines = fs.readFileSync(filePath, 'utf8').split('\n');

    lines.forEach((line, idx) => {
      const lineNo = idx + 1;

      if (/@ts-ignore|@ts-expect-error/.test(line) && !linkedIssuePattern.test(line)) {
        violations.push(`${rel}:${lineNo} unlinked TypeScript suppression (@ts-ignore/@ts-expect-error requires issue/Phase link)`);
      }

      if ((area === 'src' || area === 'server') && /(?:^|[^\w])(?::\s*any\b|\bas\s+any\b|<any>)/.test(line)) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('//') && !trimmed.startsWith('*')) {
          violations.push(`${rel}:${lineNo} bare \`any\` annotation in ${area}/`);
        }
      }

      if (/\b(?:TODO|FIXME)\b/.test(line) && !linkedIssuePattern.test(line)) {
        const locKey = `${rel}:${lineNo}`;
        if (!techDebtText.includes(locKey) && !rel.startsWith('tests/')) {
          violations.push(`${locKey} new unlinked TODO/FIXME (add issue link or track in docs/TECHNICAL_DEBT.md)`);
        }
      }
    });
  }
}

if (violations.length > 0) {
  console.error(`Suppression/debt guardrails failed (${violations.length}):`);
  for (const v of violations) console.error(`- ${v}`);
  process.exitCode = 1;
} else {
  console.log('Suppression & debt guardrails passed.');
}
