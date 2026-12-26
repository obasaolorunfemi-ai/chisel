import { describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createChisel, createHistory, historyCsv, historyTotals, removeEmDashes } from '../src/index.js';
import { fileItems } from '../src/node.js';

const store = () => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };
const T = 'Madam Adaeze was late — we walked home. My sister Bisola — the doctor — came home from Ibadan.';
const run = (h: ReturnType<typeof createHistory>, variety?: string) => { const r = removeEmDashes(T, { format: 'plain' }); return { r, batch: h.record(r.removed, r.text, { variety }) }; };
const total = (h: ReturnType<typeof createHistory>, change: string) => historyTotals(h.rows).find((t) => t.change === change);

describe('the history of corrections', () => {
  it('counts what was kept, changed and undone', () => {
    const h = createHistory();
    const { r, batch } = run(h);
    expect(total(h, 'em dash to comma')).toMatchObject({ made: 2, kept: 0 });
    batch.settle(r.text.replace('late. We', 'late; we'));
    expect(total(h, 'em dash to full stop')).toMatchObject({ made: 1, kept: 0, changed: 1, undone: 0 });
    expect(total(h, 'em dash to comma')).toMatchObject({ made: 2, kept: 2 });
    batch.settle(r.text.replace('late. We', 'late — we'));
    expect(total(h, 'em dash to full stop')).toMatchObject({ made: 1, changed: 0, undone: 1 });
    batch.undo();
    expect(total(h, 'em dash to comma')).toMatchObject({ made: 2, kept: 0, undone: 2 });
  });
  it('stores counts and never the writing', () => {
    const s = store(), h = createHistory({ storage: s, now: () => new Date('2026-12-26T10:00:00Z') });
    const { r, batch } = run(h, 'nigerian');
    batch.settle(r.text);
    h.normal('ai-vocabulary', { variety: 'nigerian' });
    h.normal('Ada said this whole sentence');
    const raw = [...s.m.values()].join();
    expect(raw).not.toMatch(/Adaeze|Bisola|Ibadan|doctor|sentence|late/);
    expect(JSON.parse(raw).rows[0]).toEqual({ rule: 'spaced-em-dash', change: 'em dash to full stop', variety: 'nigerian', month: '2026-12', made: 1, kept: 1, changed: 0, undone: 0, normal: 0 });
    expect(createHistory({ storage: s }).rows).toEqual(h.rows);
    expect(historyCsv(h.rows).split('\n')[0]).toBe('month,variety,rule,change,made,kept,changed,undone,normal');
  });
  it('can be turned off and deleted, even half way through', () => {
    const s = store(), h = createHistory({ storage: s });
    const { r, batch } = run(h);
    h.clear(); batch.settle(r.text);
    expect(h.rows).toEqual([]);
    h.turn(false); run(h); h.normal('x');
    expect(h.rows).toEqual([]);
    expect(createHistory({ storage: s }).on).toBe(false);
  });
  it('survives a broken or refused store, and says nothing about an emptied page', () => {
    expect(createHistory({ storage: { getItem: () => '{bad', setItem: () => {} } }).rows).toEqual([]);
    const h = createHistory({ storage: { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } } });
    run(h).batch.settle('');
    expect(h.stored).toBe(false);
    expect(total(h, 'em dash to comma')).toMatchObject({ made: 2, kept: 0, changed: 0 });
  });
  it('is off in createChisel unless you pass one', () => {
    const off = createChisel({ refreshUrl: false }), plain = off.applyFixes(T, off.lint(T));
    expect(plain.batch).toBeUndefined();
    const history = createHistory(), on = createChisel({ refreshUrl: false, history });
    const fixed = on.applyFixes(T, on.lint(T, { variety: 'nigerian' }));
    fixed.batch!.settle(fixed.text);
    expect(fixed.text).toBe(plain.text);
    expect(history.rows.every((r) => r.variety === 'nigerian' && r.kept === r.made && r.made > 0)).toBe(true);
  });
  it('can live in a file', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'chisel-')), 'a', 'history.json');
    run(createHistory({ storage: fileItems(file) }));
    expect(createHistory({ storage: fileItems(file) }).rows).toHaveLength(2);
    expect(readFileSync(file, 'utf8')).not.toContain('Bisola');
  });
});
