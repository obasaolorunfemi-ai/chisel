// The AI side of the benchmark: answers from current models to the fixed prompts in bench/prompts.json, pinned in bench/ai.json.
// The pinned text is what is measured, so every run of the benchmark reads the same words. A new model or a new run adds items;
// nothing already pinned is changed.
//   node scripts/ai-corpus.mjs                              generate with every key present (OPENROUTER_API_KEY, ANTHROPIC_API_KEY, OPENAI_API_KEY, GEMINI_API_KEY)
//   OPENROUTER_API_KEY=… node scripts/ai-corpus.mjs --only lodestone
//                                                            free models from several families through Lodestone (@extrafemi-ai/lodestone):
//                                                            a free OpenRouter account is enough. LODESTONE_MODELS overrides the list.
//   node scripts/ai-corpus.mjs --only anthropic             one provider
//   node scripts/ai-corpus.mjs --import FILE --model NAME --source NOTE
//                                                            pin answers written elsewhere: FILE is an ES module whose default
//                                                            export maps prompt id to text
// Model names: ANTHROPIC_MODEL (default claude-sonnet-5-5), OPENAI_MODEL and GEMINI_MODEL (no default: name the model you mean).
// Each prompt is sent once, with the fixed system prompt and the provider's default sampling.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const ROOT = new URL('..', import.meta.url);
const PROMPTS = JSON.parse(readFileSync(new URL('bench/prompts.json', ROOT), 'utf8'));
const LIST = new URL('bench/ai.json', ROOT);
const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };

export function loadAi() {
  return existsSync(LIST) ? JSON.parse(readFileSync(LIST, 'utf8')).items : [];
}

/** A light edit, done the same way every time: the steps most "make it sound human" advice gives, and nothing more.
    Markdown marks are dropped (as pasting into a document does), long dashes become commas, curly quotes become straight, and a short list of words that guides tell people to cut is swapped
    for a plain word. The list is public advice, so it overlaps with what Chisel looks for: that is the point of measuring it. */
export const EDIT_SWAPS = [
  [/\bdelv(e|es|ed|ing) into\b/gi, (_, e) => ({ e: 'look at', es: 'looks at', ed: 'looked at', ing: 'looking at' })[e.toLowerCase()]],
  [/\b([Aa]) crucial\b/g, '$1n important'], [/\bcrucial\b/gi, 'important'], [/\bpivotal\b/gi, 'key'], [/\btapestry\b/gi, 'mix'], [/\blandscape\b/gi, 'scene'],
  [/\bleverag(e|es|ed|ing)\b/gi, (_, e) => ({ e: 'use', es: 'uses', ed: 'used', ing: 'using' })[e.toLowerCase()]],
  [/\butiliz(e|es|ed|ing)\b/gi, (_, e) => ({ e: 'use', es: 'uses', ed: 'used', ing: 'using' })[e.toLowerCase()]],
  [/\brobust\b/gi, 'strong'], [/\bseamless(ly)?\b/gi, (_, l) => (l ? 'smoothly' : 'smooth')], [/\bfoster(s|ed|ing)?\b/gi, (_, e) => ({ s: 'builds', ed: 'built', ing: 'building' })[e?.toLowerCase()] ?? 'build'],
  [/\bunderscor(e|es|ed|ing)\b/gi, (_, e) => ({ e: 'show', es: 'shows', ed: 'showed', ing: 'showing' })[e.toLowerCase()]],
  [/\brealm\b/gi, 'area'], [/\btestament to\b/gi, 'sign of'], [/\bnavigat(e|es|ed|ing)\b/gi, (_, e) => ({ e: 'handle', es: 'handles', ed: 'handled', ing: 'handling' })[e.toLowerCase()]],
  [/\b(Moreover|Furthermore|Additionally), /g, 'Also, '], [/\bIt is (?:important|worth) (?:to note|noting) that /g, ''],
  [/\b(?:In conclusion|Ultimately|Overall), (\w)/g, (_, c) => c.toUpperCase()],
];
export function lightEdit(text) {
  // Pasting a chat answer into a document drops the Markdown: headings, bold and italic marks, horizontal rules.
  let s = text.replace(/^#{1,6}\s+/gm, '').replace(/\*\*([^*\n]+)\*\*/g, '$1').replace(/__([^_\n]+)__/g, '$1')
    .replace(/(?<![*\w])\*([^*\n]+)\*(?![*\w])/g, '$1').replace(/^\s*(?:---+|\*\*\*+)\s*$/gm, '');
  s = s.replace(/\s*[\u2014\u2013]\s*/g, ', ').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"');
  for (const [re, to] of EDIT_SWAPS) s = s.replace(re, to);
  return s.replace(/,\s*,/g, ',').replace(/ {2,}/g, ' ');
}

// Free OpenRouter models from different families, as listed on 2026-12-19. Each is asked on its own, with no fallback to another
// model, so every answer records exactly which model wrote it. A model that has been withdrawn fails and is reported, nothing more.
const FREE_MODELS = ['z-ai/glm-5.3:free', 'google/gemma-4-31b-it:free', 'nvidia/nemotron-3-ultra-550b-a55b:free', 'prime-intellect/intellect-4:free'];

async function loadLodestone() {
  try { return await import('@extrafemi-ai/lodestone'); } catch {}
  if (process.env.LODESTONE_PATH) return import(pathToFileURL(resolve(process.env.LODESTONE_PATH)).href);
  throw new Error('Lodestone is not installed. Run: npm install --no-save @extrafemi-ai/lodestone (or set LODESTONE_PATH to its dist/index.js)');
}

const PROVIDERS = {
  lodestone: {
    key: 'OPENROUTER_API_KEY', models: () => (process.env.LODESTONE_MODELS ? process.env.LODESTONE_MODELS.split(',').map((m) => m.trim()) : FREE_MODELS),
    label: 'OpenRouter free model through Lodestone, default sampling',
    async ask(model, system, prompt) {
      const { createLodestone } = await loadLodestone();
      const ai = (this.client ??= createLodestone({ openrouter: { apiKey: process.env.OPENROUTER_API_KEY }, budgetMs: 180_000 }));
      const r = await ai.complete({ system, prompt, maxTokens: 2000, route: [{ provider: 'openrouter', model, apiKey: process.env.OPENROUTER_API_KEY }] });
      return r.text;
    },
  },
  anthropic: {
    key: 'ANTHROPIC_API_KEY', model: () => process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
    async ask(model, system, prompt) {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST', headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model, max_tokens: 2000, system, messages: [{ role: 'user', content: prompt }] }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(`${res.status} ${JSON.stringify(j).slice(0, 300)}`);
      return j.content.filter((c) => c.type === 'text').map((c) => c.text).join('');
    },
  },
  openai: {
    key: 'OPENAI_API_KEY', model: () => process.env.OPENAI_MODEL,
    async ask(model, system, prompt) {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST', headers: { authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'content-type': 'application/json' },
        body: JSON.stringify({ model, messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }] }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(`${res.status} ${JSON.stringify(j).slice(0, 300)}`);
      return j.choices[0].message.content;
    },
  },
  gemini: {
    key: 'GEMINI_API_KEY', model: () => process.env.GEMINI_MODEL,
    async ask(model, system, prompt) {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST', headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY, 'content-type': 'application/json' },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: prompt }] }] }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(`${res.status} ${JSON.stringify(j).slice(0, 300)}`);
      return j.candidates[0].content.parts.map((p) => p.text).join('');
    },
  },
};

function save(items) {
  writeFileSync(LIST, JSON.stringify({
    note: 'Answers from AI models to the fixed prompts in bench/prompts.json, used to measure how often a tool catches AI writing. The text is pinned so every run measures the same words. `source` says how each answer was produced.',
    items,
  }, null, 1) + '\n');
}

async function main() {
  const items = loadAi();
  const today = new Date().toISOString().slice(0, 10);
  const file = arg('--import');
  if (file) {
    const model = arg('--model'), source = arg('--source');
    if (!model || !source) { console.error('--import needs --model and --source'); process.exit(2); }
    const texts = (await import(pathToFileURL(resolve(file)).href)).default;
    for (const p of PROMPTS.prompts) {
      if (!texts[p.id] || items.some((x) => x.promptId === p.id && x.model === model)) continue;
      items.push({ id: `${p.id}@${model}`, promptId: p.id, variety: p.variety, genre: p.genre, model, source, date: today, text: texts[p.id].trim() });
    }
    save(items);
    console.log(`${items.length} answers pinned`);
    return;
  }
  const only = arg('--only');
  for (const [name, prov] of Object.entries(PROVIDERS)) {
    if (only && only !== name) continue;
    if (!process.env[prov.key]) { console.log(`${name}: no ${prov.key}, skipped`); continue; }
    const list = prov.models ? prov.models() : [prov.model()];
    if (!list[0]) { console.log(`${name}: set ${name.toUpperCase()}_MODEL to the model you mean, skipped`); continue; }
    provider: for (const model of list) for (const p of PROMPTS.prompts) {
      if (items.some((x) => x.promptId === p.id && x.model === model)) continue;
      try {
        const text = (await prov.ask(model, PROMPTS.system, p.prompt)).trim();
        items.push({ id: `${p.id}@${model}`, promptId: p.id, variety: p.variety, genre: p.genre, model, source: prov.label ?? `${name} API, default sampling`, date: today, text });
        save(items);
        console.log(`${name} ${model} ${p.id}: ${text.split(/\s+/).length} words`);
      } catch (e) {
        console.log(`${name} ${model} ${p.id}: failed (${String(e.message).slice(0, 200)})`);
        if (/\bauth\b|401|403/.test(String(e.message))) { console.log(`${name}: the key was refused, stopping`); break provider; }
      }
    }
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
