import { describe, expect, it } from 'vitest';
import { createDismissals, dismissalFor, lint, americanReaders, applyFixes } from '../src/index.js';

const store = () => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };
const VOCAB = 'We delve into a pivotal and meticulous review of the work.';
const find = (t: string, text: string) => lint(t).findings.find((f) => f.text.toLowerCase() === text)!;

describe('dismissals', () => {
  it('leaves out the dismissed wording and stops it counting', () => {
    expect(lint(VOCAB).counts.strong).toBeGreaterThanOrEqual(3);
    const mine = createDismissals();
    expect(mine.add(find(VOCAB, 'delve'))).toMatchObject({ text: 'delve' });
    const r = lint(VOCAB, { dismissed: mine.list });
    expect(r.findings.some((f) => f.text === 'delve')).toBe(false);
    expect(r.findings.some((f) => f.text === 'pivotal')).toBe(true);
    // Two words are left, which is below the count that makes a strong mark.
    expect(r.counts.strong).toBe(0);
    expect(r.dismissed).toBe(1);
    expect(r.summary).toMatch(/1 more was left out/);
  });
  it('matches whatever the case', () => {
    const mine = createDismissals();
    mine.add(find(VOCAB, 'delve'));
    expect(lint('Delve in.', { dismissed: mine.list }).findings).toHaveLength(0);
  });
  it('never dismisses an unambiguous sign, even from a stored list', () => {
    const t = 'I hope this helps!';
    const f = lint(t).findings[0]!;
    expect(f.severity).toBe('unambiguous');
    expect(dismissalFor(f)).toBeNull();
    expect(lint(t, { dismissed: [{ ruleId: f.ruleId }] }).counts.unambiguous).toBe(1);
  });
  it('remembers the rule and not the words for long, numbered or linked matches', () => {
    for (const text of ['It is not just a wallet, but a partner for life', 'https://example.com/x', 'ada@example.com', 'the 12 workers'])
      expect(dismissalFor({ ruleId: 'r', text, severity: 'weak', origin: 'rule' })).toEqual({ ruleId: 'r' });
  });
  it('works on house style marks, and leaves dismissed fixes alone', () => {
    const profile = americanReaders();
    const f = lint('Please do the needful.', { profile }).findings.find((x) => x.origin === 'profile')!;
    expect(lint('Please do the needful.', { profile, dismissed: [dismissalFor(f)!] }).findings).toHaveLength(0);
    const t = 'The app boasts a fast checkout.';
    const b = lint(t).findings.find((x) => x.fixable)!;
    expect(applyFixes(t, lint(t, { dismissed: [dismissalFor(b)!] })).text).toBe(t);
  });
  it('keeps them in storage, once each, and forgets on request', () => {
    const storage = store();
    const a = createDismissals({ storage });
    a.add(find(VOCAB, 'delve')); a.add(find(VOCAB, 'delve')); a.add(find(VOCAB, 'pivotal'));
    const b = createDismissals({ storage });
    expect(b.list).toHaveLength(2);
    b.remove(b.list[0]!);
    // `a` has not reloaded; adding must not bring back what `b` removed.
    a.add(find(VOCAB, 'meticulous'));
    expect(createDismissals({ storage }).list.map((d) => d.text)).toEqual(['pivotal', 'meticulous']);
    b.clear();
    expect(createDismissals({ storage }).list).toHaveLength(0);
  });
  it('survives broken or refused storage', () => {
    const bad = store(); bad.m.set('chisel:dismissed', '{"no":1}');
    expect(createDismissals({ storage: bad }).list).toEqual([]);
    const no = createDismissals({ storage: { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } } });
    no.add(find(VOCAB, 'delve'));
    expect(no.list).toHaveLength(1);
    expect(no.kept).toBe(false);
  });
});
