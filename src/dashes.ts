/* Em dashes: find every one, and take it out. What goes in its place depends on the sentence: a pair around an aside becomes commas, or
   brackets when the aside has commas of its own; a dash after a label, or before a list or an explanation, becomes a colon; a dash between two full sentences
   becomes a full stop; between two figures it becomes "to"; anything else becomes a comma. Words are never changed, apart from the capital
   letter after a new full stop. Code and links are left alone. Deterministic, no network. */
import type { TextFormat } from './types.js';

export interface DashEdit { start: number; end: number; before: string; after: string; /** The next letter opens a sentence now. */ capital?: boolean }
export interface DashOptions { /** `markdown` (default) leaves code alone. */ format?: TextFormat }

// The long dash and its relatives, the HTML spellings, and the two ways people type one: a spaced short dash, and two or three hyphens.
const DASH = /[ \t]*(?:[—―⸺⸻]|&mdash;|&#8212;|&#x2014;)+(?:[ \t]*(?:[—―⸺⸻]|&mdash;|&#8212;|&#x2014;))*[ \t]*|(?<=[\p{L}\p{N})\]"'’”%]) – (?=[\p{L}("'‘“])|(?<=[\p{L})\]"'’”%])(?: -{2,3} |-{2,3})(?=[\p{L}("'‘“])/giu;
const SENTENCE_END = /[.!?…](?=["'’”)\]*_]*\s)|\n[ \t]*\n|\n(?=[ \t]*(?:[-*•>#|]|\d+[.)])\s?)/g;
const JOINED = /^(?:and|but|or|nor|so|yet|which|who|whom|whose|that|because|though|although|if|when|while|not|even|especially|including|with|without|to|for|as|like)\b/i;
const CLAUSE = /^(?:(?:I|we|he|she|they|it|you)(?:['’](?:s|re|m|ve|d|ll))?\s+\S+|(?:that|there|this)(?:['’]s| is| was| are| were| has)\b|(?:these|those) (?:are|were|have)\b)/i;
const SAID = /^(?:I|we|he|she|they|you)\s+(?:said|says|asked|asks|wrote|writes|replied|added|think|thinks|thought|believe|suppose|guess|mean|know|told|explained|admitted)\b/i;
const LEANS = /^["'“‘(*_]*(?:if|when|whenever|while|although|though|because|after|before|since|as|once|unless|until|whether|given|despite|in|on|at|for|from|with|without|to|by)\b/i;
const VERB = /\b(?:am|is|are|was|were|be|has|have|had|do|does|did|will|would|can|could|shall|should|may|might|must|went|came|got|made|took|gave|knew|saw|left|found|said|told|felt|kept|ran|won|lost|\p{L}+n['’]t|\p{L}{2,}ed)\b|['’](?:re|m|ve|ll)\b/iu;
const LIST = /^[^,;:()]{1,45}(?:,\s+[^,;:()]{1,45})*,?\s+(?:and|or)\s+[^,;:()]{1,60}$/;
const wordsIn = (s: string) => (s.match(/[\p{L}\p{N}]+/gu) ?? []).length;

/** Every em dash in the text, with what should replace it. Nothing is changed. */
export function findEmDashes(text: string, opts: DashOptions = {}): DashEdit[] {
  const blank = (m: string) => m.replace(/[^\n]/g, '\u0001');
  let scan = text;
  if (opts.format !== 'plain') scan = scan.replace(/```[\s\S]*?```/g, blank).replace(/~~~[\s\S]*?~~~/g, blank).replace(/`[^`\n]+`/g, blank);
  // A dash is rarely part of a link, but one that is has to stay. A link stops at a long dash that has a word straight after it.
  scan = scan.replace(/\bhttps?:\/\/[^\s<>"—―]+/gi, blank);

  const hits = [...scan.matchAll(DASH)].map((m) => ({ start: m.index, end: m.index + m[0].length, hit: m[0] }));
  if (!hits.length) return [];
  const ends = [...scan.matchAll(SENTENCE_END)].map((m) => m.index + (m[0].startsWith('\n') ? 0 : 1));

  // Group the dashes by the sentence they are in.
  const groups: { from: number; to: number; hits: typeof hits }[] = [];
  let e = 0;
  for (const h of hits) {
    while (e < ends.length && ends[e]! <= h.start) e++;
    const from = e ? ends[e - 1]! : 0, to = ends[e] ?? scan.length;
    const last = groups.at(-1);
    if (last && last.from === from) last.hits.push(h); else groups.push({ from, to, hits: [h] });
  }

  const out: DashEdit[] = [];
  for (const g of groups) {
    const edits = g.hits.map((h) => ({ h, edit: atEdge(scan, h) }));
    const inner = edits.filter((x) => !x.edit);
    const between = inner.length === 2 ? scan.slice(inner[0]!.h.end, inner[1]!.h.start) : '';
    const bracket = /,(?!\d)/.test(between) && !/[()\n]/.test(between);
    for (const { h, edit } of edits) {
      let after = ', ', capital = false;
      if (edit !== null) after = edit;
      else if (inner.length === 2) after = !bracket ? ', ' : h === inner[0]!.h ? ' (' : ') ';
      else if (inner.length === 1) {
        const left = scan.slice(g.from, h.start).trim(), right = scan.slice(h.end, g.to).replace(/[.!?…\s]+$/, '');
        const open = left.lastIndexOf('(') > left.lastIndexOf(')');
        const full = wordsIn(left) >= 3 && !open && !left.includes(':');
        // A label or a newspaper's place line: "Step 1 — Open the app", "LAGOS, Nigeria — Traders say".
        if (left && wordsIn(left) <= 5 && !open && /^["“(*_]*[\p{Lu}\d]/u.test(left) && /^["“*_]*\p{Lu}/u.test(right) && !/^I\b/.test(right) && !VERB.test(left) && !LEANS.test(left) && !left.includes(':')) after = ': ';
        // A list summed up: "Buses, taxis, bikes — they all stopped".
        else if (full && left.includes(',') && /^(?:they|these|those)\b(?:\s\S+)?\s(?:all|are|were)\b/i.test(right)) after = ': ';
        else if (full && CLAUSE.test(right) && !SAID.test(right) && !LEANS.test(left) && wordsIn(right) >= 3) {
          if (VERB.test(left)) { after = '. '; capital = true; } else after = ': ';
        } else if (full && right.includes(',') && LIST.test(right) && !JOINED.test(right) && !LEANS.test(left) && right.split(/,|\band\b|\bor\b/).every((p) => wordsIn(p) <= 5)) after = ': ';
      }
      out.push({ start: h.start, end: h.end, before: text.slice(h.start, h.end), after, ...(capital ? { capital } : {}) });
    }
  }
  return out;
}

/** The replacement for a dash that has no words on one side, or already has punctuation next to it. Null when the sentence decides. */
function atEdge(scan: string, h: { start: number; end: number; hit: string }): string | null {
  // Only the last part of a long line matters. The mark in front keeps it from looking like the start of one.
  const near = scan.slice(Math.max(0, h.start - 200), h.start), br = near.lastIndexOf('\n');
  const line = br >= 0 ? near.slice(br + 1) : h.start > 200 ? `x${near}` : near, prev = scan[h.start - 1] ?? '\n', next = scan[h.end] ?? '\n';
  if ((prev === '|' || !line.trim()) && next === '|' || prev === '|' && next === '\n') return ' - ';
  if (prev === '|') return ' ';
  // Opening a line, a list item, a quotation or a bracket, as before the name under a quote.
  if (/^[ \t]*(?:(?:[-*•>]|#{1,6}|\d+[.)])[ \t]*)*$/.test(line)) return /[-*•>#.)]$/.test(line) ? ' ' : (/^[ \t]*/.exec(h.hit)![0]);
  if (/[(\[“‘]/.test(prev) || (prev === '"' && /\s/.test(scan[h.start - 2] ?? ' '))) return '';
  // Speech that is cut off.
  if (/["'”’]/.test(next) && !/\s$/.test(h.hit)) { const after = scan[h.end + 1] ?? ' '; if (/[\s.,;:!?)]/.test(after)) return '...'; }
  if (next === '\n') {
    if (/[.!?…:;,]["'”’)\]*_]*$/.test(line)) return '';
    return /^\n[ \t]*\p{Ll}/u.test(scan.slice(h.end, h.end + 40)) ? ',' : '.';
  }
  if (/[.,;:!?)\]]/.test(next)) return '';
  if (/[.!?…,;:]["'”’)\]*_]*$/.test(line)) return ' ';
  if (/\d/.test(prev) && /\d/.test(next) && !/\s/.test(h.hit)) return ' to ';
  return null;
}

/** Puts edits into the text. */
export function applyDashEdits(text: string, edits: readonly DashEdit[]): string {
  let out = '', at = 0, capital = false;
  const add = (part: string) => { out += capital ? part.charAt(0).toUpperCase() + part.slice(1) : part; if (part) capital = false; };
  for (const d of [...edits].sort((a, b) => a.start - b.start)) {
    add(text.slice(at, d.start));
    out += d.after;
    capital = !!d.capital;
    at = d.end;
  }
  add(text.slice(at));
  return out;
}

/** Takes every em dash out of the text and puts the right punctuation in its place. Read the changed sentences again afterwards. */
export function removeEmDashes(text: string, opts: DashOptions = {}): { text: string; removed: DashEdit[] } {
  const removed = findEmDashes(text, opts);
  return { text: applyDashEdits(text, removed), removed };
}
