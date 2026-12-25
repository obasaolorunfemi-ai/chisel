/* Checks a mark against the writer's own earlier writing. "Normal for me" is the writer's word for it; this is evidence for it.
   Give it something the person wrote before, and the listed words and habits found there stop counting towards a strong mark.
   Only words from the pack's own lists and rule names are kept, never the writing. Nothing here touches the network. */
import { DEFAULT_PACK } from './defaultpack.js';
import { countWords, lint } from './rules.js';
import type { Rulepack } from './types.js';

/** What a person's earlier writing showed. Safe to store: it holds list words and rule ids, and nothing else from the text. */
export interface OwnWriting {
  /** Words from the AI vocabulary lists that the person already used. Other forms of the word are covered too. */
  words: string[];
  /** Rules that fired on the earlier writing. Unambiguous rules are never among them. */
  rules: string[];
  /** How many words of earlier writing this came from. */
  read: number;
}
export interface OwnWritingResult {
  ok: boolean;
  own: OwnWriting;
  /** Why the writing could not be used, in plain words. */
  problem?: string;
}

/** Below this there is too little to say anything about how a person writes. */
export const MIN_OWN_WORDS = 150;
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

/** The part a word shares with its other forms: delve, delves, delved and delving are one word to the person who used it. */
export const stemOf = (word: string) => norm(word).replace(/ly$/, '').replace(/(?:ing|ed|es|s|e)$/, '');

/** Reads earlier writing by the same person. `before` is what earlier samples showed, to add to. */
export function learnFrom(text: string, opts: { pack?: Rulepack; before?: OwnWriting } = {}): OwnWritingResult {
  const before = opts.before ?? { words: [], rules: [], read: 0 };
  const read = countWords(String(text ?? ''));
  const no = (problem: string): OwnWritingResult => ({ ok: false, own: before, problem });
  if (read < MIN_OWN_WORDS) return no(`This is ${read} words. Chisel needs at least ${MIN_OWN_WORDS} to see how you write.`);
  const { findings, counts } = lint(text, { pack: opts.pack ?? DEFAULT_PACK, format: 'plain' });
  // A chat reply or a tool's tag left in the text means a model wrote some of it, so it cannot show how the person writes.
  if (counts.unambiguous) return no('This has words left over from a chat tool, so it cannot show how you write. Use something you wrote by yourself.');
  const words = new Set(before.words), rules = new Set(before.rules);
  for (const f of findings) {
    if (f.group === 'AI vocabulary' && /^[\p{L}\s]+$/u.test(f.text)) words.add(norm(f.text));
    else rules.add(f.ruleId);
  }
  return { ok: true, own: { words: [...words].sort(), rules: [...rules].sort(), read: before.read + read } };
}

/** Reads back what was stored, or null when it is not usable. */
export function parseOwn(raw: string | null | undefined): OwnWriting | null {
  try {
    const v = JSON.parse(raw ?? 'null');
    const strings = (x: unknown): x is string[] => Array.isArray(x) && x.length <= 2000 && x.every((s) => typeof s === 'string' && s.length < 100);
    return v && strings(v.words) && strings(v.rules) && Number.isFinite(v.read) ? { words: v.words, rules: v.rules, read: v.read } : null;
  } catch { return null; }
}

/** Where people used this word before ChatGPT: the kinds of English whose news from before 2022 has it, most common first. */
export function usedBefore(word: string, pack: Rulepack = DEFAULT_PACK): { id: string; name: string; found: number; of: number }[] {
  const w = norm(word);
  return Object.entries(pack.varieties ?? {})
    .map(([id, v]) => ({ id, name: v.name, found: v.seen?.[w] ?? 0, of: v.passages ?? 0 }))
    .filter((x) => x.found > 0 && x.of > 0)
    .sort((a, b) => b.found / b.of - a.found / a.of);
}
