/* Marks a person has said are normal for them. Kept wherever the caller keeps them, on the person's own device by default.
   Nothing here touches the network, and a dismissal changes what is shown to that person only, never the rules. */
import type { Finding, Severity } from './types.js';

/** With `text`, only that wording of the rule is dismissed. Without it, the whole rule is. */
export interface Dismissal { ruleId: string; text?: string }

/** Long matches are the writer's own sentences: useless to remember word for word, and private. Those dismiss the rule instead. */
const MAX_WORDS = 5;
const MAX_LENGTH = 48;
const MAX_KEPT = 500;

const norm = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
const same = (a: Dismissal, b: Dismissal) => a.ruleId === b.ruleId && a.text === b.text;

/** What dismissing this finding would remember, or null when it cannot be dismissed. An unambiguous sign, such as a chat reply
 *  pasted with the answer, is a mistake in the text and not a way of writing, so it always shows. */
export function dismissalFor(f: Pick<Finding, 'ruleId' | 'text' | 'severity' | 'origin'>): Dismissal | null {
  if (f.severity === 'unambiguous' || f.origin === 'judge') return null;
  const text = norm(f.text);
  const short = text.length <= MAX_LENGTH && text.split(' ').length <= MAX_WORDS && !/:\/\/|@|\d/.test(text);
  return short ? { ruleId: f.ruleId, text } : { ruleId: f.ruleId };
}

/** Builds the check `lint` uses. `severity` is the rule's own strength, before any count raises it. */
export function dismissedBy(list: readonly Dismissal[] = []): (ruleId: string, text: string, severity: Severity) => boolean {
  if (!list.length) return () => false;
  const rules = new Set<string>(), phrases = new Set<string>();
  for (const d of list) if (d.text === undefined) rules.add(d.ruleId); else phrases.add(JSON.stringify([d.ruleId, norm(d.text)]));
  return (ruleId, text, severity) => severity !== 'unambiguous' && (rules.has(ruleId) || phrases.has(JSON.stringify([ruleId, norm(text)])));
}

/** The part of `localStorage` used here, so any store with the same two methods works. */
export interface DismissalStorage { getItem(key: string): string | null; setItem(key: string, value: string): void }

function read(raw: string | null): Dismissal[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(list)) return [];
    return list.filter((d) => d && typeof d.ruleId === 'string' && (d.text === undefined || typeof d.text === 'string'))
      .map((d) => (d.text === undefined ? { ruleId: d.ruleId } : { ruleId: d.ruleId, text: d.text })).slice(-MAX_KEPT);
  } catch { return []; }
}

/** A memory of dismissals. Give it `localStorage` to keep them on the device. With no storage, or when the browser refuses it,
 *  they last until the page closes. */
export function createDismissals(opts: { storage?: DismissalStorage; key?: string } = {}) {
  const key = opts.key ?? 'chisel:dismissed';
  let list: Dismissal[] = [];
  let kept = !!opts.storage;
  // Read again before each change, so two open tabs do not undo each other.
  const load = () => { if (kept) try { list = read(opts.storage!.getItem(key)); } catch { kept = false; } };
  const save = (next: Dismissal[]) => { list = next.slice(-MAX_KEPT); if (kept) try { opts.storage!.setItem(key, JSON.stringify(list)); } catch { kept = false; } };
  load();
  return {
    /** Pass this to `lint` as `dismissed`. */
    get list(): readonly Dismissal[] { return list; },
    /** False when dismissals will be forgotten once the page closes. */
    get kept() { return kept; },
    /** Remembers a finding as normal for this person. Returns what was remembered, or null if it cannot be dismissed. */
    add(f: Pick<Finding, 'ruleId' | 'text' | 'severity' | 'origin'>): Dismissal | null {
      const d = dismissalFor(f);
      if (!d) return null;
      load();
      if (!list.some((x) => same(x, d))) save([...list, d]);
      return d;
    },
    remove(d: Dismissal) { load(); save(list.filter((x) => !same(x, d))); },
    clear() { save([]); },
    reload: load,
  };
}
