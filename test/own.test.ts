import { describe, expect, it } from 'vitest';
import { DEFAULT_PACK, learnFrom, lint, parseOwn, usedBefore, MIN_OWN_WORDS } from '../src/index.js';
import type { Rulepack } from '../src/index.js';

const PLAIN = 'My grandmother sold cloth in the market and kept every receipt in a biscuit tin under her bed. ';
const essay = (extra: string) => `${PLAIN.repeat(10)}${extra}`;
const DRAFT = 'We delve into a pivotal and meticulous review of the work.';

describe('checking against your own writing', () => {
  it('words the person already used stop counting towards a strong mark, and still show', () => {
    expect(lint(DRAFT).counts.strong).toBeGreaterThanOrEqual(3);
    const r = learnFrom(essay('I like to delve into the accounts.'));
    expect(r).toMatchObject({ ok: true, own: { words: ['delve'] } });
    const after = lint(DRAFT, { own: r.own });
    expect(after.counts.strong).toBe(0);
    expect(after.findings.find((f) => f.text === 'delve')!.message).toMatch(/your own earlier writing/);
  });
  it('covers other forms of the word', () => {
    const { own } = learnFrom(essay('I like to delve into the accounts.'));
    expect(lint('She delves into it.', { own }).findings[0]!.message).toMatch(/your own earlier writing/);
  });
  it('words the person never used still count', () => {
    const { own } = learnFrom(essay('It rained.'));
    expect(own.words).toEqual([]);
    expect(lint(DRAFT, { own }).counts.strong).toBe(lint(DRAFT).counts.strong);
  });
  it('a habit in the earlier writing is not raised to strong', () => {
    const t = 'Additionally, the bank opened. Additionally, it hired staff.';
    expect(lint(t).counts.strong).toBeGreaterThan(0);
    const { own } = learnFrom(essay('Additionally, she kept a ledger.'));
    expect(lint(t, { own }).counts.strong).toBe(0);
  });
  it('refuses writing that is too short or that a chat tool left its mark on, and never excuses an unambiguous sign', () => {
    expect(learnFrom('Too short.').problem).toMatch(String(MIN_OWN_WORDS));
    const bad = learnFrom(essay('I hope this helps!'));
    expect(bad.ok).toBe(false);
    expect(bad.problem).toMatch(/chat tool/);
    const id = lint('I hope this helps!').findings[0]!.ruleId;
    expect(lint('I hope this helps!', { own: { words: [], rules: [id], read: 200 } }).counts.unambiguous).toBe(1);
  });
  it('adds to earlier samples and keeps none of the writing', () => {
    const a = learnFrom(essay('I delve into it.'));
    const b = learnFrom(essay('A robust table.'), { before: a.own });
    expect(b.own.words).toEqual(['delve', 'robust']);
    expect(b.own.read).toBeGreaterThan(a.own.read);
    expect(JSON.stringify(b.own)).not.toMatch(/grandmother|biscuit/);
    expect(parseOwn(JSON.stringify(b.own))).toEqual(b.own);
    for (const raw of [null, '', 'x', '{}', '{"words":[1],"rules":[],"read":1}']) expect(parseOwn(raw)).toBeNull();
  });
  it('says where people used a word before ChatGPT', () => {
    const pack: Rulepack = { ...DEFAULT_PACK, varieties: {
      nigerian: { name: 'Nigerian English', words: [], evidence: 't', passages: 100, seen: { robust: 5 } },
      indian: { name: 'Indian English', words: [], evidence: 't', passages: 50, seen: { robust: 4 } },
      kenyan: { name: 'Kenyan English', words: [], evidence: 't', passages: 50, seen: {} },
    } };
    expect(usedBefore('Robust', pack).map((x) => x.id)).toEqual(['indian', 'nigerian']);
    expect(usedBefore('delve', pack)).toEqual([]);
  });
});
