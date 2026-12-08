import { describe, expect, it } from 'vitest';
import { lint, mergeProfiles, marketingStyle, MARKETING_BANNED } from '../src/index.js';

const hits = (text: string, profile: ReturnType<typeof marketingStyle>) => lint(text, { format: 'plain', profile }).findings.filter((f) => f.origin === 'profile');

describe('marketing style', () => {
  it('is not empty: every phrase on the shipped list is found in a sentence', () => {
    expect(MARKETING_BANNED.length).toBeGreaterThanOrEqual(24);
    const p = marketingStyle({ fx: false, british: false });
    for (const phrase of MARKETING_BANNED) {
      const found = hits(`We think ${phrase} is how this goes.`, p);
      expect(found.length, phrase).toBeGreaterThan(0);
    }
  });
  it('catches the word forms a plain substring test caught', () => {
    const p = marketingStyle({ fx: false, british: false });
    for (const text of ['It unleashed a wave.', 'A seamlessly easy sign up.', 'They revolutionised payments.', 'They empower businesses everywhere.', 'It was cutting-edge stuff.']) expect(hits(text, p).length, text).toBeGreaterThan(0);
  });
  it('does not flag a word that only contains the phrase in the middle', () => {
    const p = marketingStyle({ fx: false, british: false });
    expect(hits('The undiscovered islands are lovely.', p)).toHaveLength(0);
  });
  it('adds a team\'s own phrases to the shipped list', () => {
    const p = marketingStyle({ banned: ['next level', 'world class'], fx: false, british: false });
    for (const t of ['A next level offer.', 'World class support.', 'A seamless start.']) expect(hits(t, p).length, t).toBeGreaterThan(0);
  });
  it('an added stem catches its word forms', () => {
    const p = marketingStyle({ banned: ['empower', 'disrupt'], fx: false, british: false });
    for (const t of ['Empowering founders.', 'A disruption to banking.', 'The disrupted market.']) expect(hits(t, p).length, t).toBeGreaterThan(0);
  });
  it('replaces the shipped list when asked', () => {
    const p = marketingStyle({ banned: ['synergy'], replace: true, fx: false, british: false });
    expect(hits('Seamless synergy.', p).map((f) => f.text.toLowerCase())).toEqual(['synergy']);
  });
  it('allows one "X is not Y. It is Z." and flags the second', () => {
    const p = marketingStyle({ fx: false, british: false });
    const one = 'Speed is not the goal. It is the proof that the work was understood.';
    expect(hits(one, p)).toHaveLength(0);
    const two = `${one} Cost is not the issue. It is the trust that was lost.`;
    expect(hits(two, p).filter((f) => f.ruleId.endsWith(':antithesis'))).toHaveLength(1);
    expect(hits(two, marketingStyle({ fx: false, british: false, antithesisCap: 3 }))).toHaveLength(0);
  });
  it('flags a depreciation percentage taken from an exchange rate, and can be switched off', () => {
    expect(hits('The naira depreciated 129% last year.', marketingStyle({ british: false })).length).toBeGreaterThan(0);
    expect(hits('The naira depreciated 129% last year.', marketingStyle({ british: false, fx: false }))).toHaveLength(0);
  });
  it('flags US spellings, and can be switched off', () => {
    const t = 'We will prioritize the color of the center.';
    expect(hits(t, marketingStyle({ fx: false })).map((f) => f.text.toLowerCase())).toEqual(['prioritize', 'color', 'center']);
    expect(hits(t, marketingStyle({ fx: false, british: false }))).toHaveLength(0);
    expect(hits('We will prioritise the colour of the centre.', marketingStyle({ fx: false }))).toHaveLength(0);
  });
  it('tells the person what to do, with no hyphens or dashes in the words it adds', () => {
    const p = marketingStyle();
    for (const c of p.constructions ?? []) expect(c.message ?? '').not.toMatch(/[–—]| - /);
  });
});

describe('profiles', () => {
  it('whole phrases do not match inside longer words, starts do', () => {
    expect(hits('It unleashed.', { name: 'x', banned: ['unleash'] } as never)).toHaveLength(0);
    expect(hits('It unleashed.', { name: 'x', bannedStarts: ['unleash'] } as never)).toHaveLength(1);
  });
  it('merges phrases without repeats and lets a later construction replace an earlier one', () => {
    const a = { name: 'a', banned: ['Synergy'], constructions: [{ id: 'c', pattern: 'x', max: 1 }] };
    const b = { name: 'b', banned: ['synergy', 'circle back'], constructions: [{ id: 'c', pattern: 'y', max: 2 }] };
    const m = mergeProfiles('ab', a, b);
    expect(m.banned).toEqual(['Synergy', 'circle back']);
    expect(m.constructions).toEqual([{ id: 'c', pattern: 'y', max: 2 }]);
  });
});
