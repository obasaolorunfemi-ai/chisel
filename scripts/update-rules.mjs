// The weekly update. Reads the "words to watch" boxes of the Wikipedia field guide, adds phrases Chisel does not catch yet,
// drops ones the guide has removed, and stamps the pack with the date it was checked. Run after `npm run build`.
//   node scripts/update-rules.mjs [--dry-run]
//
// Anyone can edit Wikipedia, so what this job may do is narrow on purpose:
//   a phrase already caught by a hand written rule, even in a narrower form, is left alone;
//   a phrase must be in the guide today and also as it stood a week ago (vandalism is usually undone well within that);
//   only plain words and spaces are taken, never an expression, and never a phrase ending in "the" or "a";
//   a phrase found in more than 1 percent of the human baseline is refused;
//   at most 10 phrases are added in a run and 150 in all, always weak, with no fix (see auto-rules.mjs);
//   if the guide no longer looks like itself, nothing changes and the job fails so that a person looks.
import { appendFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { api, fetchBaseline } from './human-baseline.mjs';

const PAGE = 'Wikipedia:Signs of AI writing';
const SECTIONS = ['Content', 'Language and grammar', 'Style', 'Communication intended for the user'];
export const LIMITS = { settleDays: 7, perRun: 10, total: 150, maxRate: 0.01, minFound: 30 };

/** The plain phrases listed in the guide's "Words to watch" boxes, in the sections about prose. */
export function watchedPhrases(wikitext) {
  const found = new Set();
  let section = '';
  for (const line of wikitext.split('\n')) {
    const heading = /^==([^=].*?[^=])==\s*$/.exec(line);
    if (heading) section = heading[1].replace(/<[^>]*>/g, '').trim();
    if (!SECTIONS.includes(section)) continue;
    const at = line.indexOf('Words to watch');
    if (at < 0) continue;
    const box = line.slice(at).replace(/<ref\b[^>]*\/>/g, '').replace(/<ref\b[\s\S]*?<\/ref>/g, '').replace(/\{\{[Cc]ite[^{}]*\}\}/g, '').replace(/\([^()]*\)/g, ' ').replace(/&nbsp;/g, ' ');
    for (const [, item] of box.matchAll(/''((?:[^']|'(?!'))+)''/g)) for (const phrase of expand(item)) found.add(phrase);
  }
  return found;
}

/** "marks/shapes the future" becomes two phrases. Anything with blanks, brackets or two choices is left for a person. */
function expand(item) {
  const text = item.replace(/(?:\.\.\.|…)+\s*$/, '').replace(/^(?:\.\.\.|…)+/, '').trim().toLowerCase().replace(/’/g, "'");
  const words = text.split(/\s+/);
  const slashed = words.filter((w) => w.includes('/'));
  if (slashed.length > 1) return [];
  const all = slashed.length ? words[words.indexOf(slashed[0])].split('/').map((c) => words.map((w) => (w === slashed[0] ? c : w)).join(' ')) : [text];
  // A phrase that stops at "the" or "a" is half a thought, and flagging it would catch ordinary sentences.
  return all.filter((p) => /^[a-z][a-z' -]{5,59}$/.test(p) && p.split(' ').length <= 6 && !/ (?:the|a|an)$/.test(p) && !p.includes('wikipedia'));
}

const asRegex = (phrase) => new RegExp(`(?<![\\p{L}\\p{N}])${phrase.replace(/\s+/g, '\\s+')}(?![\\p{L}\\p{N}])`, 'iu');

const BEFORE = ['', ', ', 'was ', 'here is a ', 'maintains an active '];
const AFTER = ['', ' a', ' the', ' to', ' in', ' if you', ' me to', ' have', ' broader', ' revised version'];

/** True when a rule written by hand already catches the phrase, either on its own or in the narrower setting the rule asks for
 *  ("let me know" is only flagged as "let me know if you"). The weekly job must never widen what a person has narrowed. */
export function isCovered(lint, pack, phrase) {
  const every = ['rising', 'active', 'fading', 'retired', 'candidate'];
  return BEFORE.some((b) => AFTER.some((a) => lint(b + phrase + a, { pack, include: every, format: 'plain' })
    .findings.some((f) => f.start < b.length + phrase.length && f.end > b.length)));
}

/** What changes this week. No network and no files, so it can be tested. */
export function decide({ latest, settled, auto, covered, rate, now = new Date() }) {
  if (latest.size < LIMITS.minFound || settled.size < LIMITS.minFound) throw new Error(`The guide gave only ${latest.size} and ${settled.size} phrases. It has changed shape or been damaged. Nothing was changed.`);
  const removed = (auto.phrases ?? []).filter((p) => !latest.has(p.phrase) && !settled.has(p.phrase));
  const kept = (auto.phrases ?? []).filter((p) => !removed.includes(p));
  const known = new Set([...kept, ...(auto.refused ?? [])].map((p) => p.phrase));
  const added = [], refused = [...(auto.refused ?? [])];
  for (const phrase of [...settled].filter((p) => latest.has(p) && !known.has(p) && !covered(p)).sort()) {
    const r = rate(phrase);
    if (r > LIMITS.maxRate) refused.push({ phrase, rate: Math.round(r * 1000) / 1000 });
    else if (added.length < LIMITS.perRun && kept.length + added.length < LIMITS.total) added.push({ phrase, added: now.toISOString().slice(0, 10), rate: Math.round(r * 1000) / 1000 });
  }
  return { added, removed, auto: { ...auto, checkedAt: now.toISOString(), phrases: [...kept, ...added], refused } };
}

async function revision(params) {
  const j = await api({ action: 'query', prop: 'revisions', titles: PAGE, rvprop: 'ids|content', rvslots: 'main', rvlimit: '1', ...params });
  const r = j.query.pages[0].revisions[0];
  return { id: r.revid, phrases: watchedPhrases(r.slots.main.content) };
}

async function main() {
  const { lint } = await import('../dist/index.js');
  const { pack: written } = await import('../packs/default.src.mjs');
  const file = new URL('../packs/auto.json', import.meta.url);
  const auto = JSON.parse(readFileSync(file, 'utf8'));
  const now = new Date();
  const latest = await revision({});
  const settled = await revision({ rvstart: new Date(now - LIMITS.settleDays * 86400000).toISOString(), rvdir: 'older' });

  const covered = (p) => isCovered(lint, written, p);
  // The baseline is only needed when there is a phrase nobody has judged yet.
  const judged = new Set([...(auto.phrases ?? []), ...(auto.refused ?? [])].map((p) => p.phrase));
  let texts = [];
  if ([...settled.phrases].some((p) => latest.phrases.has(p) && !judged.has(p) && !covered(p))) {
    const dir = await fetchBaseline();
    texts = readdirSync(dir).filter((f) => f.endsWith('.txt')).map((f) => readFileSync(dir + f, 'utf8'));
  }
  const rate = (p) => { if (!texts.length) throw new Error('No baseline to judge against.'); const re = asRegex(p); return texts.filter((t) => re.test(t)).length / texts.length; };

  const out = decide({ latest: latest.phrases, settled: settled.phrases, auto, covered, rate, now });
  out.auto.guideRevision = settled.id;
  const report = [
    `Guide revision ${settled.id} (a week old) and ${latest.id} (today): ${settled.phrases.size} and ${latest.phrases.size} phrases read.`,
    `Added: ${out.added.map((p) => p.phrase).join(', ') || 'nothing'}`,
    `Removed: ${out.removed.map((p) => p.phrase).join(', ') || 'nothing'}`,
    `Refused (too common in human writing, or by hand): ${out.auto.refused.map((p) => p.phrase).join(', ') || 'nothing'}`,
  ].join('\n');
  console.log(report);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report + '\n');
  if (!process.argv.includes('--dry-run')) writeFileSync(file, JSON.stringify(out.auto, null, 2) + '\n');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
