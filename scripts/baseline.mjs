// The false positive gate. Runs the rules over a folder of text written by people before 2022 and prints how often each rule fires.
// Long texts are cut into passages of about 1,500 words, the size of a long draft, so one long article does not count as one draft.
// A rule that fires on ordinary human writing more than the limit is not allowed to go live as strong.
//   node scripts/baseline.mjs DIR [--limit 0.02]
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { lint, countWords } from '../dist/index.js';

const dir = process.argv[2];
if (!dir) { console.error('usage: node scripts/baseline.mjs DIR [--limit 0.02]'); process.exit(2); }
const limit = Number(process.argv[process.argv.indexOf('--limit') + 1]) || 0.02;
const files = [];
(function walk(d, depth = 0) {
  if (depth > 6) return;
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    let s; try { s = statSync(p); } catch { continue; }
    if (s.isDirectory()) walk(p, depth + 1);
    else if (/\.(md|txt|markdown)$/i.test(n) && s.size > 1500 && s.size < 400000) files.push(p);
  }
})(dir);

function passages(text, size = 1500) {
  const out = [[]];
  let n = 0;
  for (const paragraph of text.split(/\n\s*\n/)) {
    if (n >= size) { out.push([]); n = 0; }
    out[out.length - 1].push(paragraph);
    n += countWords(paragraph);
  }
  return out.map((p) => p.join('\n\n'));
}

const fired = new Map();
let texts = 0, flagged = 0, words = 0;
for (const f of files) {
  for (const t of passages(readFileSync(f, 'utf8'))) {
    if (countWords(t) < 150) continue;
    texts++; words += countWords(t);
    const r = lint(t, { format: 'markdown' });
    if (!r.ok) flagged++;
    const seen = new Set();
    for (const x of r.findings) if (x.severity !== 'weak' && !seen.has(x.ruleId)) { seen.add(x.ruleId); fired.set(x.ruleId, (fired.get(x.ruleId) ?? 0) + 1); }
  }
}
console.log(`${files.length} files, ${texts} passages, ${words} words. ${flagged} (${(100 * flagged / texts).toFixed(1)}%) had a strong or unambiguous sign.`);
const rows = [...fired].sort((a, b) => b[1] - a[1]);
for (const [id, n] of rows) console.log(`${(n / texts > limit ? 'OVER ' : '     ')}${id.padEnd(28)} ${n} texts (${(100 * n / texts).toFixed(1)}%)`);
process.exit(rows.some(([, n]) => n / texts > limit) ? 1 : 0);
