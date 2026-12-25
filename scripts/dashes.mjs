// Are em dashes a sign of AI? Counts long dashes per 1000 words in the human baselines and in the pinned AI answers. Run after `npm run build`.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { lint, punctuationCheck } from '../dist/index.js';

const root = new URL('..', import.meta.url);
const texts = (dir) => readdirSync(new URL(dir, root)).filter((f) => f.endsWith('.txt')).map((f) => readFileSync(new URL(dir + f, root), 'utf8'));
const sets = { Wikipedia: texts('.baseline/') };
if (existsSync(new URL('.baseline/regional/', root))) for (const d of readdirSync(new URL('.baseline/regional/', root))) sets[d] = texts(`.baseline/regional/${d}/`);
const ai = JSON.parse(readFileSync(new URL('bench/ai.json', root), 'utf8'));
sets['AI answers'] = (ai.answers ?? ai.items ?? Object.values(ai).find(Array.isArray) ?? ai).map((a) => a.text);

console.log('texts          any dash   3 or more and 5 per 1000 words   missing punctuation');
for (const [name, list] of Object.entries(sets)) {
  if (!list.length) continue;
  let any = 0, dense = 0, slips = 0;
  for (const t of list) {
    const r = lint(t, { format: 'plain', profile: punctuationCheck() });
    const n = r.findings.filter((f) => f.ruleId === 'spaced-em-dash').length;
    if (n) any++;
    if (n >= 3 && n / Math.max(1, r.words / 1000) >= 5) dense++;
    if (r.findings.some((f) => f.origin === 'profile')) slips++;
  }
  const pct = (x) => `${Math.round(100 * x / list.length)}%`.padStart(4);
  console.log(`${`${name} (${list.length})`.padEnd(18)} ${pct(any)}   ${pct(dense)}   ${pct(slips)}`);
}
