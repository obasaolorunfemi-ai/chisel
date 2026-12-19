// Chisel against AI detectors, on the same labelled writing. For each tool and each kind of English it reports two numbers:
// the false alarm rate on writing by people from before 2022, and the catch rate on AI writing, raw and lightly edited.
// A detector runs only when its key is in the environment; the others are skipped and say so.
//   node scripts/benchmark.mjs [--per-group 30] [--words 350] [--dry-run] [--write docs/benchmark-results.md]   after `npm run build`
//   GPTZERO_API_KEY      GPTZero            https://docs.gptzero.me
//   PANGRAM_API_KEY      Pangram            https://docs.pangram.com
//   ORIGINALITY_API_KEY  Originality.ai     https://docs.originality.ai   (its terms forbid publishing benchmark results without consent)
//   COPYLEAKS_EMAIL + COPYLEAKS_API_KEY     https://docs.copyleaks.com
//   ZEROGPT_API_KEY      ZeroGPT            https://app.theneo.io/olive-works-llc/zerogpt-docs
// Human writing: the pinned Wikipedia and regional news baselines (fetch them first with scripts/human-baseline.mjs and
// scripts/regional-baseline.mjs). AI writing: bench/ai.json (scripts/ai-corpus.mjs).
// Every answer a paid tool gives is kept under .baseline/benchmark/<tool>/, keyed by the text, so a second run costs nothing
// and a reading of the answer can be fixed without paying again. --dry-run counts the words each tool would be sent and stops.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { lint, countWords } from '../dist/index.js';
import { BASELINE_DIR } from './human-baseline.mjs';
import { regionalFolders, VARIETY_NAMES } from './regional-baseline.mjs';
import { loadAi, lightEdit } from './ai-corpus.mjs';

const arg = (name, d) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : d; };
const PER_GROUP = Number(arg('--per-group', 30));
const WORDS = Number(arg('--words', 350));
const DRY = process.argv.includes('--dry-run');
const CACHE = fileURLToPath(new URL('../.baseline/benchmark/', import.meta.url));
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (s) => createHash('sha256').update(s).digest('hex');

// ---------- the writing ----------

/** One passage of about WORDS words from the middle of a text, cut at paragraph breaks, so every tool sees texts of the same
    size as the AI answers (about 300 words) and an article's opening summary does not stand for all of it. */
function passage(text) {
  const paras = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const chunks = [[]];
  let n = 0;
  for (const p of paras) {
    if (n >= WORDS) { chunks.push([]); n = 0; }
    chunks[chunks.length - 1].push(p);
    n += countWords(p);
  }
  const ok = chunks.map((c) => c.join('\n\n')).filter((t) => countWords(t) >= 150);
  return ok.length ? ok[Math.floor((ok.length - 1) / 2)] : null;
}

/** Up to PER_GROUP texts from a folder, chosen by the hash of the file name, so the same ones are chosen on every machine. */
function humanGroup(dir) {
  if (!existsSync(dir)) return [];
  const files = readdirSync(dir).filter((f) => f.endsWith('.txt')).sort((a, b) => sha(a).localeCompare(sha(b)));
  const out = [];
  for (const f of files) {
    if (out.length >= PER_GROUP) break;
    const t = passage(readFileSync(dir + f, 'utf8'));
    if (t) out.push({ id: f.replace(/\.txt$/, ''), text: t });
  }
  return out;
}

const groups = [];
const wiki = humanGroup(BASELINE_DIR);
if (wiki.length) groups.push({ kind: 'human', variety: 'wikipedia', name: 'Wikipedia', texts: wiki });
for (const r of regionalFolders()) { const texts = humanGroup(r.dir); if (texts.length) groups.push({ kind: 'human', variety: r.variety, name: r.name, texts }); }
const ai = loadAi();
for (const [kind, edit] of [['ai', (t) => t], ['edited', lightEdit]]) {
  for (const v of Object.keys(VARIETY_NAMES)) {
    const texts = ai.filter((x) => x.variety === v).map((x) => ({ id: x.id, text: edit(x.text), model: x.model }));
    if (texts.length) groups.push({ kind, variety: v, name: VARIETY_NAMES[v], texts });
  }
}
if (!groups.some((g) => g.kind === 'human')) { console.error('No human writing on disk. Run node scripts/human-baseline.mjs and node scripts/regional-baseline.mjs first.'); process.exit(2); }
if (!groups.some((g) => g.kind === 'ai')) { console.error('No AI writing pinned. Run node scripts/ai-corpus.mjs first.'); process.exit(2); }

// ---------- the tools ----------
// `flagged` is true when the tool's own verdict says anything other than "written by a person": a "mixed" or "AI assisted"
// verdict is still an accusation for the person who wrote it. null means the answer could not be read; it is counted apart.

const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : undefined);
const TOOLS = [
  {
    id: 'chisel', name: 'Chisel', free: true,
    explains: 'Yes: every finding quotes the words, names the rule and says why',
    run: async (text) => ({ flagged: !lint(text, { format: 'plain' }).ok }),
  },
  {
    id: 'chisel-variety', name: 'Chisel, told the kind of English', free: true,
    explains: 'Yes, as above',
    run: async (text, group) => ({ flagged: !lint(text, { format: 'plain', variety: VARIETY_NAMES[group.variety] ? group.variety : undefined }).ok }),
  },
  {
    id: 'gptzero', name: 'GPTZero', env: ['GPTZERO_API_KEY'],
    explains: 'Partly: a class and probabilities, with sentences highlighted; no stated reason',
    async call(text) {
      return post('https://api.gptzero.me/v2/predict/text', { 'x-api-key': process.env.GPTZERO_API_KEY }, { document: text });
    },
    read(j) { const c = j?.documents?.[0]?.predicted_class; return c ? { flagged: c !== 'human', label: c } : null; },
  },
  {
    id: 'pangram', name: 'Pangram', env: ['PANGRAM_API_KEY'],
    explains: 'Partly: a verdict and the share of the text it calls AI, by segment; no stated reason',
    async call(text) {
      const h = { 'x-api-key': process.env.PANGRAM_API_KEY };
      const task = await post('https://text.external-api.pangram.com/task', h, { text });
      if (!task.task_id) return task;
      for (let i = 0; i < 60; i++) {
        await pause(2000);
        const j = await get(`https://text.external-api.pangram.com/task/${task.task_id}`, h);
        if (j.stage === 'STAGE_SUCCESS' || j.stage === 'STAGE_FAILED') return j;
      }
      throw new Error('Pangram did not finish in two minutes');
    },
    read(j) {
      const r = j?.result ?? j;
      const p = r?.prediction_short;
      if (p) return { flagged: !/^human/i.test(p), label: p };
      const ai = num(r?.fraction_ai), assisted = num(r?.fraction_ai_assisted) ?? 0;
      return ai === undefined ? null : { flagged: ai + assisted >= 0.5, label: `fraction_ai ${ai}` };
    },
  },
  {
    id: 'originality', name: 'Originality.ai', env: ['ORIGINALITY_API_KEY'],
    explains: 'Partly: a score with sentences highlighted; no stated reason',
    async call(text) {
      // The docs did not show the full address when this was written; ORIGINALITY_URL overrides it.
      return post(process.env.ORIGINALITY_URL || 'https://api.originality.ai/api/v3/scan', { 'X-OAI-API-KEY': process.env.ORIGINALITY_API_KEY },
        { title: 'chisel benchmark', content: text, check_ai: true, check_plagiarism: false, storeScan: false, aiModelVersion: process.env.ORIGINALITY_MODEL || 'model-5.0' });
    },
    read(j) {
      const ai = num(j?.results?.ai?.confidence?.AI) ?? num(j?.results?.ai?.confidence?.ai) ?? num(j?.score?.ai) ?? num(j?.ai?.score);
      return ai === undefined ? null : { flagged: ai >= 0.5, label: `ai ${ai}` };
    },
  },
  {
    id: 'copyleaks', name: 'Copyleaks', env: ['COPYLEAKS_EMAIL', 'COPYLEAKS_API_KEY'],
    explains: 'Partly: AI and human shares by passage; with `explain`, phrases it finds more common in AI text',
    token: null,
    async call(text) {
      if (!this.token) {
        const j = await post('https://id.copyleaks.com/v3/account/login/api', {}, { email: process.env.COPYLEAKS_EMAIL, key: process.env.COPYLEAKS_API_KEY });
        this.token = j.access_token;
      }
      const scanId = sha(text).slice(0, 32);
      return post(`https://api.copyleaks.com/v2/writer-detector/${scanId}/check`, { authorization: `Bearer ${this.token}` }, { text, sandbox: false });
    },
    read(j) {
      const ai = num(j?.summary?.ai), human = num(j?.summary?.human);
      return ai === undefined ? null : { flagged: ai > (human ?? 1 - ai), label: `ai ${ai}` };
    },
  },
  {
    id: 'zerogpt', name: 'ZeroGPT', env: ['ZEROGPT_API_KEY'],
    explains: 'Partly: a percentage with sentences highlighted; no stated reason',
    async call(text) {
      return post(process.env.ZEROGPT_URL || 'https://api.zerogpt.com/api/detect/detectText', { ApiKey: process.env.ZEROGPT_API_KEY }, { input_text: text });
    },
    read(j) {
      const d = j?.data ?? {};
      const pct = num(d.fakePercentage) ?? num(d.ai_percentage);
      if (pct !== undefined) return { flagged: pct >= 50, label: `${pct}%` };
      return typeof d.isHuman === 'number' ? { flagged: d.isHuman < 50, label: `isHuman ${d.isHuman}` } : null;
    },
  },
];

async function post(url, headers, body) {
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(120000) });
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${text.slice(0, 300)}`);
  return JSON.parse(text);
}
async function get(url, headers) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(60000) });
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${text.slice(0, 300)}`);
  return JSON.parse(text);
}

/** A paid tool's answer for one text: from the kept copy when there is one, otherwise asked once and kept. */
async function ask(tool, text) {
  const dir = `${CACHE}${tool.id}/`;
  const file = `${dir}${sha(text)}.json`;
  let raw;
  if (existsSync(file)) raw = JSON.parse(readFileSync(file, 'utf8'));
  else {
    mkdirSync(dir, { recursive: true });
    for (let i = 0; ; i++) {
      try { raw = await tool.call(text); break; } catch (e) {
        if (i >= 3 || !/^(429|5\d\d)/.test(e.message)) return { error: e.message };
        await pause(5000 * (i + 1));
      }
    }
    writeFileSync(file, JSON.stringify(raw) + '\n');
    await pause(500);
  }
  const v = tool.read(raw);
  return v ?? { error: 'answer could not be read' };
}

// ---------- the run ----------

const active = TOOLS.filter((t) => t.free || t.env.every((k) => process.env[k]));
for (const t of TOOLS.filter((t) => !active.includes(t))) console.error(`${t.name}: skipped, no ${t.env.join(' and ')}`);

const allTexts = groups.flatMap((g) => g.texts);
const words = allTexts.reduce((s, t) => s + countWords(t.text), 0);
console.error(`${groups.filter((g) => g.kind === 'human').reduce((s, g) => s + g.texts.length, 0)} human passages, ${ai.length} AI answers (each raw and edited), ${words.toLocaleString('en-GB')} words sent to each tool.`);
if (DRY) {
  for (const t of active.filter((t) => !t.free)) {
    const todo = allTexts.filter((x) => !existsSync(`${CACHE}${t.id}/${sha(x.text)}.json`));
    console.error(`${t.name}: ${todo.length} texts not yet kept, ${todo.reduce((s, x) => s + countWords(x.text), 0).toLocaleString('en-GB')} words to pay for`);
  }
  process.exit(0);
}

/** results[tool][kind][variety] = { n, flagged, errors } */
const results = {};
const perModel = {};
for (const tool of active) {
  perModel[tool.id] = {};
  results[tool.id] = {};
  for (const g of groups) {
    const cell = (results[tool.id][g.kind] ??= {})[g.variety] = { n: 0, flagged: 0, errors: 0 };
    for (const t of g.texts) {
      const v = tool.free ? await tool.run(t.text, g) : await ask(tool, t.text);
      if (v.error) { cell.errors++; if (cell.errors === 1) console.error(`${tool.name} ${g.kind} ${g.variety}: ${v.error}`); continue; }
      cell.n++;
      if (v.flagged) cell.flagged++;
      if (g.kind === 'ai' && t.model) { const m = (perModel[tool.id][t.model] ??= { n: 0, flagged: 0, errors: 0 }); m.n++; if (v.flagged) m.flagged++; }
    }
  }
  console.error(`${tool.name}: done`);
}

// ---------- the report ----------

/** Wilson 95% interval, so a rate from 18 texts is not read as if it came from 1,800. */
function wilson(k, n) {
  if (!n) return [0, 0];
  const z = 1.96, p = k / n, d = 1 + z * z / n;
  const c = (p + z * z / (2 * n)) / d, h = (z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / d;
  return [Math.max(0, c - h), Math.min(1, c + h)];
}
const pct = (x) => `${Math.round(100 * x)}%`;
const cell = (c) => {
  if (!c || !c.n) return c?.errors ? `no answer (${c.errors})` : 'n/a';
  const [lo, hi] = wilson(c.flagged, c.n);
  return `${pct(c.flagged / c.n)} (${c.flagged}/${c.n}; ${pct(lo)}–${pct(hi)})${c.errors ? ` +${c.errors} unread` : ''}`;
};
const sum = (cells) => cells.filter(Boolean).reduce((a, c) => ({ n: a.n + c.n, flagged: a.flagged + c.flagged, errors: a.errors + c.errors }), { n: 0, flagged: 0, errors: 0 });

const lines = [];
const out = (s = '') => lines.push(s);
const humanVarieties = groups.filter((g) => g.kind === 'human').map((g) => g.variety);
const aiVarieties = [...new Set(groups.filter((g) => g.kind === 'ai').map((g) => g.variety))];
const label = (v) => (v === 'wikipedia' ? 'Wikipedia' : VARIETY_NAMES[v]?.replace(' English', '') ?? v);
const date = new Date().toISOString().slice(0, 10);
const models = [...new Set(ai.map((x) => x.model))].join(', ');

out(`## Results, ${date}`);
out();
out(`Each cell: share flagged (flagged/texts; 95% interval). A text is about ${WORDS} words. Human writing: up to ${PER_GROUP} passages per group, written before 2022. AI writing: ${ai.length} answers to fixed prompts from ${models}.`);
out();
out(`### Summary`);
out();
out(`| tool | false alarms on human writing | catches raw AI writing | catches lightly edited AI writing | explains its result |`);
out(`|---|---:|---:|---:|---|`);
for (const t of active) {
  const r = results[t.id];
  out(`| ${t.name} | ${cell(sum(Object.values(r.human ?? {})))} | ${cell(sum(Object.values(r.ai ?? {})))} | ${cell(sum(Object.values(r.edited ?? {})))} | ${t.explains} |`);
}
out();
out(`### False alarms on human writing, by kind of English`);
out();
out(`Lower is better.`);
out();
out(`| tool | ${humanVarieties.map(label).join(' | ')} |`);
out(`|---|${humanVarieties.map(() => '---:').join('|')}|`);
for (const t of active) out(`| ${t.name} | ${humanVarieties.map((v) => cell(results[t.id].human?.[v])).join(' | ')} |`);
out();
for (const [kind, title] of [['ai', 'Catch rate on raw AI writing'], ['edited', 'Catch rate on lightly edited AI writing']]) {
  out(`### ${title}, by the kind of English asked for`);
  out();
  out(`Higher is better.`);
  out();
  out(`| tool | ${aiVarieties.map(label).join(' | ')} |`);
  out(`|---|${aiVarieties.map(() => '---:').join('|')}|`);
  for (const t of active) out(`| ${t.name} | ${aiVarieties.map((v) => cell(results[t.id][kind]?.[v])).join(' | ')} |`);
  out();
}
const byModel = [...new Set(ai.map((x) => x.model))];
if (byModel.length > 1) {
  out(`### Catch rate on raw AI writing, by model`);
  out();
  out(`| tool | ${byModel.join(' | ')} |`);
  out(`|---|${byModel.map(() => '---:').join('|')}|`);
  for (const t of active) out(`| ${t.name} | ${byModel.map((m) => cell(perModel[t.id]?.[m])).join(' | ')} |`);
  out();
}
const skipped = TOOLS.filter((t) => !active.includes(t)).map((t) => t.name);
if (skipped.length) { out(`Not run (no key given): ${skipped.join(', ')}.`); out(); }

console.log(lines.join('\n'));
const file = arg('--write');
if (file) writeFileSync(file, lines.join('\n') + '\n');
const json = arg('--json');
if (json) writeFileSync(json, JSON.stringify({ date, perGroup: PER_GROUP, words: WORDS, models, results }, null, 1) + '\n');
