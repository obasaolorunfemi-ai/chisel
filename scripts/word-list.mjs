// Keeps packs/words.json, the list of flagged words that are older than ChatGPT, in step with the rules. Part of the weekly update.
//   node scripts/word-list.mjs [--dry-run]
//
// A new word joins on its own only with proof of age: it has to be in the human writing from before 2022 that Chisel is measured on.
// Dictionary dates are read by a person, because the dictionary does not allow automated readers. Until then the page says "before 2022".
// A word leaves when no rule lists it any more. No network.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const ACTIVE = ['rising', 'active', 'fading'];

/** What the list should be for this pack. `stemOf` treats "delves" and "delve" as one word. */
export function syncWords({ list, pack, auto, stemOf, now = new Date() }) {
  const single = (w) => /^[a-z]{4,30}$/.test(w);
  const listed = pack.rules.filter((r) => ACTIVE.includes(r.status) && r.kind === 'words' && (r.group === 'AI vocabulary' || r.group === 'watched phrases')).flatMap((r) => r.match.map((w) => w.toLowerCase()));
  const stems = new Set(listed.flatMap((w) => [stemOf(w), stemOf(w.split(' ')[0])]));
  const kept = list.words.filter((w) => stems.has(stemOf(w.word)) || stems.has(stemOf(w.word.split(' ')[0])));
  const have = new Set(kept.map((w) => stemOf(w.word)));
  const rate = new Map((auto.phrases ?? []).map((p) => [p.phrase, p.rate]));
  const news = (w) => Object.values(pack.varieties ?? {}).reduce((n, v) => n + (v.seen?.[w] ?? 0), 0);
  const added = [];
  for (const word of listed) {
    if (!single(word) || have.has(stemOf(word))) continue;
    const found = news(word) ? 'news' : rate.get(word) > 0 ? 'Wikipedia' : null;
    if (!found) continue;
    have.add(stemOf(word));
    added.push({ word, found, added: now.toISOString().slice(0, 10) });
  }
  return { added, removed: list.words.filter((w) => !kept.includes(w)), list: { ...list, checkedAt: now.toISOString(), words: [...kept, ...added] } };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { DEFAULT_PACK } = await import('../dist/index.js');
  const { stemOf } = await import('../dist/own.js');
  const file = new URL('../packs/words.json', import.meta.url);
  const out = syncWords({ list: JSON.parse(readFileSync(file, 'utf8')), pack: DEFAULT_PACK, auto: JSON.parse(readFileSync(new URL('../packs/auto.json', import.meta.url), 'utf8')), stemOf });
  console.log(`Words older than ChatGPT: ${out.list.words.length}. Added: ${out.added.map((w) => w.word).join(', ') || 'none'}. Removed: ${out.removed.map((w) => w.word).join(', ') || 'none'}.`);
  if (!process.argv.includes('--dry-run')) writeFileSync(file, `${JSON.stringify(out.list, null, 1)}\n`);
}
