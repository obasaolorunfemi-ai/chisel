/* A record of the corrections Chisel made and what the person did with them: kept, changed to something else, or undone.
   Only counts are kept: the rule, the kind of change, the kind of English chosen, and the month. Never the wording, the document, the day,
   or who wrote it. It goes where the caller puts it. Nothing here touches the network, and nothing here changes a rule. */
import type { DismissalStorage } from './dismiss.js';

export type Outcome = 'kept' | 'changed' | 'undone';
export interface HistoryRow {
  rule: string;
  /** What was done, such as "em dash to comma", "reworded" or "taken out". Empty on a row that only counts marks called normal. */
  change: string;
  /** The kind of English chosen, such as `nigerian`. Empty when none was. */
  variety: string;
  /** YYYY-MM */
  month: string;
  /** Corrections made. Those not yet in `kept`, `changed` or `undone` have no known outcome. */
  made: number; kept: number; changed: number; undone: number;
  /** Times someone said a mark of this rule is normal for them. */
  normal: number;
}
/** A correction, as `applyFixes` and `removeEmDashes` return them. `start` and `end` point into the text before the change. */
export interface Correction { ruleId?: string; before: string; after: string; start: number; end: number }

const COUNTS = ['made', 'kept', 'changed', 'undone', 'normal'] as const;
const MAX_ROWS = 2000;
const AROUND = 10;
const clean = (s: unknown, re: RegExp, other: string) => (typeof s === 'string' && re.test(s) ? s : other);
const ruleName = (s: unknown) => clean(s, /^[\w:.-]{1,80}$/, 'other');
const varietyName = (s: unknown) => clean(s, /^[a-z][a-z+-]{0,60}$/, '');
const DASH = /^[ \t]*(?:[—―⸺⸻–]|-{2,3}|&mdash;|&#8212;|&#x2014;)/i;
const MARKS: Record<string, string> = { ',': 'comma', '.': 'full stop', ':': 'colon', '(': 'brackets', ')': 'brackets', to: '“to”', '...': 'three dots' };

/** Names a change without quoting anything from the text. */
function changeOf(c: Correction): string {
  const to = c.after.trim();
  if (DASH.test(c.before)) return MARKS[to] ? `em dash to ${MARKS[to]}` : 'em dash taken out';
  return to ? 'reworded' : 'taken out';
}

function read(raw: string | null): { on: boolean; rows: HistoryRow[] } {
  try {
    const d = JSON.parse(raw ?? 'null');
    const rows: HistoryRow[] = (Array.isArray(d?.rows) ? d.rows : []).filter((r: HistoryRow) => r && typeof r.rule === 'string' && /^\d{4}-\d{2}$/.test(r.month)).map((r: HistoryRow) => {
      const row = { rule: ruleName(r.rule), change: clean(r.change, /^[a-z “”]{0,40}$/, 'reworded'), variety: varietyName(r.variety), month: r.month } as HistoryRow;
      for (const k of COUNTS) row[k] = Number.isSafeInteger(r[k]) && r[k] > 0 ? r[k] : 0;
      return row;
    });
    return { on: d?.on !== false, rows: rows.slice(-MAX_ROWS) };
  } catch { return { on: true, rows: [] }; }
}

export interface HistoryBatch {
  /** Compares the text as it is now with the corrections, and counts each as kept, changed or undone. It may be called again later. */
  settle(textNow: string): void;
  /** The person took all of these corrections back. */
  undo(): void;
}

/** Keeps the counts. Give it `localStorage`, or any store with the same two methods. With none, they last as long as the program. */
export function createHistory(opts: { storage?: DismissalStorage; key?: string; now?: () => Date } = {}) {
  const key = opts.key ?? 'chisel:history';
  let state: { on: boolean; rows: HistoryRow[] } = { on: true, rows: [] };
  let stored = !!opts.storage;
  // Read again before each change, so two open tabs do not undo each other.
  const load = () => { if (stored) try { state = read(opts.storage!.getItem(key)); } catch { stored = false; } };
  const save = () => { state.rows = state.rows.slice(-MAX_ROWS); if (stored) try { opts.storage!.setItem(key, JSON.stringify(state)); } catch { stored = false; } };
  type Id = Pick<HistoryRow, 'rule' | 'change' | 'variety' | 'month'>;
  const find = (id: Id) => state.rows.find((r) => r.rule === id.rule && r.change === id.change && r.variety === id.variety && r.month === id.month);
  const rowFor = (id: Id) => { let r = find(id); if (!r) { r = { ...id, made: 0, kept: 0, changed: 0, undone: 0, normal: 0 }; state.rows.push(r); } return r; };
  const month = () => (opts.now?.() ?? new Date()).toISOString().slice(0, 7);
  load();

  return {
    get rows(): readonly HistoryRow[] { return state.rows; },
    /** False once recording was turned off. What was counted before stays until `clear`. */
    get on() { return state.on; },
    /** False when the counts will be forgotten once the program or page closes. */
    get stored() { return stored; },
    turn(on: boolean) { load(); state.on = on; save(); },
    clear() { load(); state.rows = []; save(); },
    reload: load,

    /** Counts corrections that were just made. `text` is the result with them in it. It is used to see what becomes of them, and is not stored. */
    record(corrections: readonly Correction[], text: string, o: { variety?: string } = {}): HistoryBatch {
      load();
      if (!state.on || !corrections.length) return { settle() {}, undo() {} };
      const when = month(), variety = varietyName(o.variety);
      let shift = 0;
      const items = [...corrections].sort((a, b) => a.start - b.start).map((c) => {
        const at = c.start + shift, end = at + c.after.length;
        shift += c.after.length - (c.end - c.start);
        const left = text.slice(Math.max(0, at - AROUND), at), right = text.slice(end, end + AROUND);
        const id: Id = { rule: ruleName(c.ruleId ?? (DASH.test(c.before) ? 'spaced-em-dash' : 'other')), change: changeOf(c), variety, month: when };
        rowFor(id).made++;
        // Held in memory only, until the batch is let go.
        return { id, now: left + text.slice(at, end) + right, was: (left + c.before + right).toLowerCase(), outcome: null as Outcome | null };
      });
      save();
      const move = (next: (i: (typeof items)[number]) => Outcome) => {
        load();
        if (!state.on) return;
        for (const i of items) {
          const to = next(i), row = find(i.id);
          if (to === i.outcome) continue;
          // The history may have been deleted in between. Then there is nothing to correct.
          if (row) { if (i.outcome) row[i.outcome] = Math.max(0, row[i.outcome] - 1); if (row.kept + row.changed + row.undone < row.made) row[to]++; }
          i.outcome = to;
        }
        save();
      };
      return {
        settle(textNow) {
          // An empty page says nothing about the corrections.
          if (!textNow.trim()) return;
          const low = textNow.toLowerCase();
          move((i) => (textNow.includes(i.now) ? 'kept' : low.includes(i.was) ? 'undone' : 'changed'));
        },
        undo() { move(() => 'undone'); },
      };
    },
    /** Someone said a mark of this rule is normal for them. */
    normal(ruleId: string, o: { variety?: string } = {}) {
      load();
      if (!state.on) return;
      rowFor({ rule: ruleName(ruleId), change: '', variety: varietyName(o.variety), month: month() }).normal++;
      save();
    },
  };
}
export type History = ReturnType<typeof createHistory>;

export type HistoryTotal = Omit<HistoryRow, 'variety' | 'month'>;
/** Adds up rows for each rule and change, most used first. Rows from several people or apps can be joined first. */
export function historyTotals(rows: readonly HistoryRow[]): HistoryTotal[] {
  const by = new Map<string, HistoryTotal>();
  for (const r of rows) {
    const k = `${r.rule}\n${r.change}`;
    let t = by.get(k);
    if (!t) by.set(k, t = { rule: r.rule, change: r.change, made: 0, kept: 0, changed: 0, undone: 0, normal: 0 });
    for (const c of COUNTS) t[c] += r[c];
  }
  return [...by.values()].sort((a, b) => b.made + b.normal - a.made - a.normal);
}

/** The rows as a table that opens in any spreadsheet. */
export function historyCsv(rows: readonly HistoryRow[]): string {
  const cols = ['month', 'variety', 'rule', 'change', ...COUNTS] as const;
  return `${[cols.join(','), ...rows.map((r) => cols.map((c) => r[c]).join(','))].join('\n')}\n`;
}
