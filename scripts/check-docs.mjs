/**
 * Regression guardrail: fails if any markdown file under docs/ (excluding docs/archive/)
 * is not referenced from another documentation file.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function walkDocs(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'archive') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkDocs(full, acc);
    else if (entry.name.endsWith('.md')) acc.push(full);
  }
  return acc;
}

const docsFiles = walkDocs(path.join(root, 'docs'));
const corpusFiles = [
  path.join(root, 'README.md'),
  path.join(root, 'CONTRIBUTING.md'),
  path.join(root, 'packages', 'contracts', 'README.md'),
  ...docsFiles,
].filter((f) => fs.existsSync(f));

const corpusByFile = new Map(corpusFiles.map((f) => [f, fs.readFileSync(f, 'utf8')]));
const orphans = [];

for (const docPath of docsFiles) {
  const rel = path.relative(root, docPath).split(path.sep).join('/');
  const base = path.basename(docPath);
  if (rel === 'docs/README.md') continue;

  const referenced = corpusFiles.some((other) => {
    if (other === docPath) return false;
    const text = corpusByFile.get(other) ?? '';
    return text.includes(base) || text.includes(rel);
  });

  if (!referenced) {
    orphans.push(rel);
  }
}

if (orphans.length > 0) {
  console.error(`Orphan docs detected (${orphans.length}):`);
  for (const o of orphans) console.error(`- ${o} (link it from docs/README.md or another doc)`);
  process.exitCode = 1;
} else {
  console.log(`Docs link check passed (${docsFiles.length} docs verified, 0 orphans).`);
}
