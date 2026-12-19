// A place to try a new sign before it goes in the pack. Each candidate is measured on writing by people from before 2022
// (Wikipedia and the regional news, by kind of English) and on the pinned AI answers, split in two: the "tune" half may be looked
// at while writing a candidate, the "test" half is only for the score. A candidate is worth porting when it fires on almost no
// human passage in any kind of English and on a fair share of the test half.
//   node scripts/sign-lab.mjs [--show ID]          after `npm run build`; --show prints the matches for one candidate
// Nothing here changes what Chisel reports.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { countWords } from '../dist/index.js';
import { BASELINE_DIR } from './human-baseline.mjs';
import { regionalFolders } from './regional-baseline.mjs';
import { loadAi, lightEdit } from './ai-corpus.mjs';

const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const LIMIT = 0.02;
// Only answers written in the session that wrote these candidates may be looked at; every other model's answers are test only.
const TUNE = new Set(['nigerian', 'kenyan', 'british']);
const TUNE_MODEL = 'claude-opus-5-5';
const isTune = (x) => x.model === TUNE_MODEL && TUNE.has(x.variety);

function passages(text, size = 350) {
  const out = [[]];
  let n = 0;
  for (const p of text.split(/\n\s*\n/)) { if (n >= size) { out.push([]); n = 0; } out[out.length - 1].push(p); n += countWords(p); }
  return out.map((p) => p.join('\n\n')).filter((t) => countWords(t) >= 150);
}
const read = (dir) => existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.txt')).flatMap((f) => passages(readFileSync(dir + f, 'utf8'))) : [];

// ---------- candidates ----------
// Each returns the quoted spans it would flag. `at` is how many spans a text needs before it counts.

const TITLE = String.raw`(?:Commissioner|Superintendent|Secretary|Cabinet Secretary|Chief Commissioner|spokes(?:man|woman|person)|official|officer|chairman|chairwoman|chairperson|Minister|Director|President|Governor|organi[sz]er|representative|engineer|trader|resident|member|leader|source|manager|head|coordinator)`;
const SAY = String.raw`(?:said|told|added|noted|explained|stated|warned|urged|assured)`;
const NAME = /\b[A-Z][a-z]+(?:[-'][A-Z]?[a-z]+)?\s+(?:[A-Z]\.\s+)?[A-Z][a-z]+(?:-[A-Z][a-z]+)?\b/;

const candidates = [
  {
    id: 'unnamed-official', at: 2,
    why: 'Speakers named only by their role. Reporters name the people they quote; models avoid inventing names.',
    spans(text) {
      const out = [];
      const title = new RegExp(String.raw`\b${TITLE}s?\b`, 'i');
      const nameNext = /(?:^|,\s*|\b(?:Mr|Mrs|Ms|Dr|Prof|Nana|Hon)\.?\s+)[A-Z][a-z]+(?:\s+[A-Z]\.)?\s+[A-Z][a-z]+(?:-[A-Z][a-z]+)?\s*(?:,|$)/;
      for (const sentence of text.split(/(?<=[.!?]["”]?)\s+/)) {
        const m = sentence.match(new RegExp(String.raw`\b${SAY}\b`));
        if (!m) continue;
        // The speaker: what comes before the verb (after any closing quote), or after it when the verb comes first ("said a spokeswoman").
        const head = sentence.slice(0, m.index).split(/["”]\s*,?\s*/).pop().trim();
        const tail = sentence.slice(m.index + m[0].length).trim();
        const speaker = /^(?:he|she|they|it|we|i)$/i.test(head) || !head ? (/^(?:the|a|an|one)\b/i.test(tail) ? tail.replace(/[.!?]["”]?$/, '') : '') : head;
        if (!speaker || !title.test(speaker) || speaker.split(/\s+/).length > 25) continue;
        // Named: a first and last name standing as its own phrase in the speaker ("the Commissioner, Tunji Bello," or "chairman Simon Kimutu").
        const parts = speaker.split(/,\s*/);
        if (parts.some((p) => /^(?:(?:Mr|Mrs|Ms|Dr|Prof|Nana|Hon)\.?\s+)?[A-Z][a-z]+(?:\s+[A-Z]\.)?(?:\s+[A-Z][a-z]+(?:-[A-Z][a-z]+)?)+$/.test(p.trim()))) continue;
        if (/\b(?:chairman|chairwoman|secretary|spokes(?:man|woman|person)|director|president|minister|governor|commissioner)\s+(?:[A-Z][a-z]+\s+){1,3}[A-Z][a-z]+\s*$/i.test(speaker) && !/\bthe\s+[A-Z]/.test(speaker)) continue;
        out.push(speaker.slice(0, 80));
      }
      return out;
    },
  },
  {
    id: 'bare-title', at: 1,
    why: 'A job title used as if it were a name, with no person: "Superintendent told supporters". The name was left out.',
    spans: (text) => [...text.matchAll(new RegExp(String.raw`(?:^|[.!?]\s+)((?:Chief |Deputy )?(?:Commissioner|Superintendent|Cabinet Secretary|Transport Cabinet Secretary|Chief Commissioner|Mayor|Principal|Director|Minister))\s+${SAY}\b`, 'g'))].map((m) => m[1]),
  },
  {
    id: 'essay-moves', at: 2,
    why: 'Stock moves of a generated opinion piece: the reveal, the call to act, the even-handed concession.',
    spans: (text) => [...text.matchAll(/\b(?:The truth is(?: that)?|It is time (?:we|for us|to)|must stop treating [^.]{3,40}? and start treating|The question is no longer|(?:Critics|Sceptics|Skeptics|Opponents) (?:raise|have raised|make) (?:reasonable|valid|fair|legitimate) (?:concerns|points|questions)|Until then,|Let us (?:fix|not|be|stop|start|give)|Let's give|is surely worth|deserves to survive|is not a law of nature|This isn['’]t about being|That does not mean it will|is a fair question|The (?:research|evidence|data) (?:backs this up|is clear)|It (?:shouldn['’]t|should not) be\.)/g)].map((m) => m[0]),
  },
  {
    id: 'stand-in-specifics', at: 2,
    why: 'Places and people kept vague where a reporter would name them: "a city hotel", "a local landscaping company".',
    spans: (text) => [...text.matchAll(/\b(?:a (?:city|downtown|local|nearby) (?:hotel|restaurant|company|firm|business|school|church|hall)|a local [a-z]+ (?:company|firm|business)|one of the group['’]s organi[sz]ers|a member of a [a-z' ]+ (?:association|group)|who spoke on condition of anonymity)\b/g)].map((m) => m[0]),
  },
  {
    id: 'even-rhythm', at: 1, dropped: 'fired on 7% of Wikipedia passages and on no AI answer (2026-12-19)',
    why: 'Sentences of nearly the same length all the way through. People speed up and slow down.',
    spans(text) {
      const sentences = text.replace(/\n+/g, ' ').split(/(?<=[.!?])\s+(?=[A-Z"“])/).map((s) => countWords(s)).filter((n) => n >= 3);
      if (sentences.length < 12) return [];
      const mean = sentences.reduce((a, b) => a + b, 0) / sentences.length;
      const sd = Math.sqrt(sentences.reduce((a, b) => a + (b - mean) ** 2, 0) / sentences.length);
      const cv = sd / mean;
      return cv < Number(process.env.CV ?? 0.3) ? [`${sentences.length} sentences, ${mean.toFixed(0)} words on average, spread ${cv.toFixed(2)}`] : [];
    },
  },
];

// ---------- measure ----------

const human = [];
const wiki = read(BASELINE_DIR);
if (wiki.length) human.push({ id: 'wikipedia', texts: wiki });
for (const r of regionalFolders()) { const t = read(r.dir); if (t.length) human.push({ id: r.variety, texts: t }); }
const ai = loadAi();
const aiSets = [
  ['tune', ai.filter(isTune).map((x) => x.text)],
  ['test', ai.filter((x) => !isTune(x)).map((x) => x.text)],
  ['test, edited', ai.filter((x) => !isTune(x)).map((x) => lightEdit(x.text))],
  ['other models', ai.filter((x) => x.model !== TUNE_MODEL).map((x) => x.text)],
];

const fires = (c, t) => c.spans(t).length >= c.at;
const pct = (k, n) => (n ? `${Math.round((100 * k) / n)}%` : 'n/a');
const show = arg('--show');
console.log(`| candidate | ${human.map((h) => `${h.id} (${h.texts.length})`).join(' | ')} | ${aiSets.map(([n, t]) => `AI ${n} (${t.length})`).join(' | ')} |`);
console.log(`|---|${human.map(() => '---:').join('|')}|${aiSets.map(() => '---:').join('|')}|`);
for (const c of candidates) {
  const h = human.map((g) => { const k = g.texts.filter((t) => fires(c, t)).length; return `${k / g.texts.length > LIMIT ? '**' : ''}${pct(k, g.texts.length)}${k / g.texts.length > LIMIT ? '**' : ''}`; });
  const a = aiSets.map(([, ts]) => pct(ts.filter((t) => fires(c, t)).length, ts.length));
  console.log(`| ${c.id} | ${h.join(' | ')} | ${a.join(' | ')} |`);
}
const any = (t) => candidates.some((c) => !c.dropped && fires(c, t));
console.log(`| any of them, dropped ones left out | ${human.map((g) => pct(g.texts.filter(any).length, g.texts.length)).join(' | ')} | ${aiSets.map(([, ts]) => pct(ts.filter(any).length, ts.length)).join(' | ')} |`);
console.log(`\nBold: over ${LIMIT * 100}% of human passages. Tune half: ${[...TUNE].join(', ')}. Passages of about 350 words.`);

if (show) {
  const c = candidates.find((x) => x.id === show);
  for (const g of human) for (const t of g.texts) if (fires(c, t)) console.log(`\n[human ${g.id}] ${c.spans(t).join(' | ')}`);
  for (const x of ai) { const s = c.spans(x.text); if (s.length) console.log(`\n[AI ${x.promptId}${s.length >= c.at ? ' FIRES' : ''}] ${s.join(' | ')}`); }
}
