// The false alarm gate, per kind of English. Runs the rules over writing by people from before 2022 (the Wikipedia baseline and the
// regional news baseline) and reports, for each kind of English, how often a strong or unambiguous sign fires, which rules fire, and
// how often each AI vocabulary word appears. A rule must pass for every kind of English, not just the one most writing online is in.
//   node scripts/varieties.mjs [--limit 0.02] [--write docs/varieties.md] [--save]      run after `npm run build`
// --save writes packs/varieties.json, which the pack is built from, and baseline/measured.json, the numbers the site shows. Build again after it.
// Exit code 1 when a rule is over the limit for any kind of English, read as that kind of English.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { lint, countWords, DEFAULT_PACK } from '../dist/index.js';
import { BASELINE_DIR } from './human-baseline.mjs';
import { regionalFolders } from './regional-baseline.mjs';

const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const LIMIT = Number(arg('--limit')) || 0.02;
const pack = DEFAULT_PACK;
const SHOWN = new Set(['rising', 'active', 'fading']);

/** Texts are cut into passages of about 1,500 words, the size of a long draft, as in scripts/baseline.mjs. A news article is one passage. */
function passages(text, size = 1500) {
  const out = [[]];
  let n = 0;
  for (const paragraph of text.split(/\n\s*\n/)) {
    if (n >= size) { out.push([]); n = 0; }
    out[out.length - 1].push(paragraph);
    n += countWords(paragraph);
  }
  return out.map((p) => p.join('\n\n')).filter((t) => countWords(t) >= 150);
}
const MIN_PASSAGES = 20; // Fewer than this says too little about a kind of English to list it.
const read = (dir) => existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.txt')).flatMap((f) => passages(readFileSync(dir + f, 'utf8'))) : [];

const corpora = [];
const wiki = read(BASELINE_DIR);
if (wiki.length) corpora.push({ id: 'wikipedia', name: 'Wikipedia (reference prose)', texts: wiki });
for (const r of regionalFolders()) { const texts = read(r.dir); if (texts.length) corpora.push({ id: r.variety, name: r.name, texts, articles: readdirSync(r.dir).filter((f) => f.endsWith('.txt')).length }); }
if (!corpora.length) { console.error('No baseline on disk. Run node scripts/human-baseline.mjs and node scripts/regional-baseline.mjs first.'); process.exit(2); }

const vocabRules = pack.rules.filter((r) => r.group === 'AI vocabulary' && r.kind === 'words' && SHOWN.has(r.status));
const vocabWords = [...new Set(vocabRules.flatMap((r) => r.match.map((w) => w.toLowerCase())))];
const wordRe = new Map(vocabWords.map((w) => [w, new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/\s+/g, '\\s+')}(?![\\p{L}\\p{N}])`, 'iu')]));

function measure(texts, variety) {
  const fired = new Map();
  let flagged = 0, vocabStrong = 0, words = 0;
  for (const t of texts) {
    words += countWords(t);
    const r = lint(t, { format: 'markdown', variety });
    if (!r.ok) flagged++;
    if (r.findings.some((f) => f.group === 'AI vocabulary' && f.severity === 'strong')) vocabStrong++;
    const seen = new Set();
    for (const f of r.findings) if (f.severity !== 'weak' && !seen.has(f.ruleId)) { seen.add(f.ruleId); fired.set(f.ruleId, (fired.get(f.ruleId) ?? 0) + 1); }
  }
  return { n: texts.length, words, flagged, vocabStrong, fired };
}
const pct = (a, b) => (b ? (100 * a / b).toFixed(1) : '0.0');

const results = corpora.map((c) => ({
  ...c,
  plain: measure(c.texts),
  own: pack.varieties?.[c.id] ? measure(c.texts, c.id) : null,
  rates: Object.fromEntries(vocabWords.map((w) => [w, c.texts.filter((t) => wordRe.get(w).test(t)).length / c.texts.length])),
}));

// Words ordinary in a kind of English: in at least 3% of its passages, and in three or more. Whether they are more common there than in
// American or British English does not matter: a word people there write is not a sign that a machine did.
const suggestions = {};
for (const r of results) {
  if (r.id === 'wikipedia' || r.plain.n < MIN_PASSAGES) continue;
  suggestions[r.id] = vocabWords.filter((w) => r.rates[w] >= 0.03 && Math.round(r.rates[w] * r.plain.n) >= 3).sort((a, b) => r.rates[b] - r.rates[a]);
}

const lines = [];
const out = (s = '') => { lines.push(s); console.log(s); };
out(`# False alarms by kind of English`);
out();
out(`Pack ${pack.name} ${pack.version}. Writing by people from before 2022. A passage is about 1,500 words; a news article is one passage. Limit for any one rule: ${(LIMIT * 100).toFixed(0)}% of passages.`);
out();
out(`| writing | passages | words | any strong sign | AI vocabulary strong | read as its own kind of English |`);
out(`|---|---:|---:|---:|---:|---:|`);
for (const r of results) out(`| ${r.name} | ${r.plain.n} | ${r.plain.words.toLocaleString('en-GB')} | ${pct(r.plain.flagged, r.plain.n)}% | ${pct(r.plain.vocabStrong, r.plain.n)}% | ${r.own ? `${pct(r.own.flagged, r.own.n)}% any, ${pct(r.own.vocabStrong, r.own.n)}% vocabulary` : 'n/a'} |`);
out();
out(`## Rules that fired as strong or unambiguous`);
out();
const ruleIds = [...new Set(results.flatMap((r) => [...r.plain.fired.keys()]))].sort();
out(`| rule | ${results.map((r) => r.id).join(' | ')} |`);
out(`|---|${results.map(() => '---:').join('|')}|`);
let over = false;
for (const id of ruleIds) {
  const cells = results.map((r) => {
    const n = r.plain.fired.get(id) ?? 0, own = r.own ? (r.own.fired.get(id) ?? 0) : n;
    if (own / r.plain.n > LIMIT) over = true;
    return `${own / r.plain.n > LIMIT ? '**' : ''}${pct(n, r.plain.n)}%${r.own && own !== n ? ` (${pct(own, r.plain.n)}%)` : ''}${own / r.plain.n > LIMIT ? '**' : ''}`;
  });
  out(`| ${id} | ${cells.join(' | ')} |`);
}
out();
out(`In brackets: the same passages read with their own kind of English. Bold: over the limit.`);
out();
out(`## How often each AI vocabulary word appears (share of passages)`);
out();
out(`| word | ${results.map((r) => r.id).join(' | ')} |`);
out(`|---|${results.map(() => '---:').join('|')}|`);
for (const w of vocabWords.filter((w) => results.some((r) => r.rates[w] >= 0.02))) out(`| ${w} | ${results.map((r) => `${(100 * r.rates[w]).toFixed(1)}`).join(' | ')} |`);
out();
out(`## Words ordinary in each kind of English`);
out();
out(`A word qualifies when it is in at least 3% of that kind of English's passages, and in three or more of them. Kinds of English with fewer than ${MIN_PASSAGES} passages are left out.`);
out();
for (const [id, ws] of Object.entries(suggestions)) out(`- ${id}: ${ws.join(', ') || 'none'}`);
out();
out(`## How the writing was chosen`);
out();
out('Wikipedia: pinned revisions of featured articles from before 2022 (`baseline/wikipedia.json`). News: articles captured by the Internet Archive between 2018 and 2021, up to 25 from each of one to four papers per kind of English (`baseline/regional.json`). Only the addresses are kept. The Archive lists a site\'s addresses in alphabetical order, so a sample leans towards titles early in the alphabet, the same way for every kind of English. News is one kind of writing: business email and formal letters, where words such as "kindly" and "delve" are most common, are not measured.');

const file = arg('--write');
if (file) writeFileSync(file, lines.join('\n') + '\n');
if (process.argv.includes('--save')) {
  const today = new Date().toISOString().slice(0, 10);
  const { pages } = JSON.parse(readFileSync(new URL('../baseline/regional.json', import.meta.url), 'utf8'));
  const { onDisk } = await import('./regional-baseline.mjs');
  const count = (r, w) => Math.round(r.rates[w] * r.plain.n);
  const listed = results.filter((r) => suggestions[r.id]);
  const varieties = Object.fromEntries(listed.map((r) => {
    const papers = [...new Set(pages.filter((p) => p.variety === r.id && onDisk(p)).map((p) => p.source))];
    const words = suggestions[r.id];
    return [r.id, {
      name: r.name, words, passages: r.plain.n, seen: Object.fromEntries(vocabWords.filter((w) => count(r, w)).map((w) => [w, count(r, w)])),
      evidence: `Measured ${today} on ${r.plain.n} passages from ${r.articles} news articles (2018 to 2021) in ${papers.join(', ')}. ${words.length ? `Ordinary there: ${words.map((w) => `"${w}" in ${pct(count(r, w), r.plain.n)}%`).join(', ')}.` : 'None of the listed words was in 3% of them.'}`,
    }];
  }));
  writeFileSync(new URL('../packs/varieties.json', import.meta.url), JSON.stringify(varieties, null, 1) + '\n');
  const wikipedia = results.find((r) => r.id === 'wikipedia');
  writeFileSync(new URL('../baseline/measured.json', import.meta.url), JSON.stringify({
    date: today, pack: pack.version,
    wikipedia: wikipedia && { passages: wikipedia.plain.n, words: wikipedia.plain.words, flagged: wikipedia.plain.flagged },
    news: listed.map((r) => ({ id: r.id, name: r.name, articles: r.articles, passages: r.plain.n, words: r.plain.words, flagged: r.plain.flagged, vocabStrong: r.plain.vocabStrong, over: [...(r.own ?? r.plain).fired].filter(([, n]) => n / r.plain.n > LIMIT).map(([id, n]) => ({ id, n })) })),
  }, null, 1) + '\n');
}
console.error(JSON.stringify({ suggestions }, null, 1));
process.exit(over ? 1 : 0);
