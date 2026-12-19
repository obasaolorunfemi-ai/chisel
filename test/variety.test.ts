import { describe, expect, it } from 'vitest';
import { lint, judgePrompt, judge, americanReaders, mergeProfiles, marketingStyle, DEFAULT_PACK, validatePack } from '../src/index.js';
import type { Rulepack } from '../src/index.js';

// A pack with one measured variety, so these tests do not depend on what the shipped pack lists today.
const pack: Rulepack = {
  ...DEFAULT_PACK,
  varieties: {
    nigerian: { name: 'Nigerian English', words: ['delve', 'delves', 'meticulous', 'garner'], evidence: 'test' },
    indian: { name: 'Indian English', words: ['pivotal'], noEscalate: ['sentence-initial-additionally'], evidence: 'test' },
  },
};
// Short business English with four listed words. Without a variety it reaches the strong mark.
const MEMO = 'We will delve into the figures with meticulous care, garner support from the board and enhance reporting before Friday.';

describe('the variety option', () => {
  it('without a variety, four listed words in a short text make a strong mark, and the message names the kinds of English that use them', () => {
    const r = lint(MEMO, { pack });
    expect(r.counts.strong).toBeGreaterThan(0);
    const delve = r.findings.find((f) => f.text === 'delve')!;
    expect(delve.severity).toBe('strong');
    expect(delve.message).toMatch(/ordinary in Nigerian English/);
    expect(r.variety).toBeUndefined();
  });
  it('read as Nigerian English, its ordinary words stay marked as weak and no longer count', () => {
    const r = lint(MEMO, { pack, variety: 'nigerian' });
    expect(r.counts.strong).toBe(0);
    expect(r.ok).toBe(true);
    const delve = r.findings.find((f) => f.text === 'delve')!;
    expect(delve.severity).toBe('weak');
    expect(delve.message).toMatch(/ordinary word in Nigerian English/);
    expect(r.variety).toEqual({ id: 'nigerian', name: 'Nigerian English' });
    expect(r.comparedWith).toMatch(/read as Nigerian English/);
    expect(r.vocabulary.distinct).toBe(1);
  });
  it('words a variety does not list still count', () => {
    const t = 'The robust, seamless and multifaceted plan will foster growth and bolster trust.';
    expect(lint(t, { pack, variety: 'nigerian' }).counts.strong).toBe(lint(t, { pack }).counts.strong);
  });
  it('accepts several varieties, and the name and id in any case', () => {
    const r = lint('A pivotal, meticulous plan will delve deep and garner support.', { pack, variety: ['Nigerian', 'INDIAN'] });
    expect(r.counts.strong).toBe(0);
    expect(r.variety?.name).toBe('Nigerian English and Indian English');
  });
  it('stops a listed rule from being raised to strong', () => {
    const t = 'Additionally, the bank opened. Additionally, it hired staff.';
    expect(lint(t, { pack }).counts.strong).toBeGreaterThan(0);
    expect(lint(t, { pack, variety: 'indian' }).counts.strong).toBe(0);
  });
  it('an unknown variety changes nothing and says so', () => {
    const r = lint(MEMO, { pack, variety: 'martian' });
    expect(r.counts.strong).toBe(lint(MEMO, { pack }).counts.strong);
    expect(r.warnings.join(' ')).toMatch(/no measurements for the variety "martian".*nigerian, indian/);
  });
  it('a pack with no varieties still works, and old packs stay valid', () => {
    const { varieties, ...old } = pack;
    expect(lint(MEMO, { pack: old as Rulepack, variety: 'nigerian' }).warnings.join(' ')).toMatch(/Known: none/);
    expect(validatePack(pack).ok).toBe(true);
  });
  it('the shipped pack lists the varieties it measured, each with its evidence', () => {
    for (const [id, v] of Object.entries(DEFAULT_PACK.varieties ?? {})) {
      expect(v.name, id).toMatch(/English$/);
      expect(v.evidence.length, id).toBeGreaterThan(20);
      expect(Array.isArray(v.words), id).toBe(true);
    }
  });
});

describe('the judge and the variety', () => {
  it('tells the model which English the text is in', () => {
    const p = judgePrompt('Kindly revert with the figures.', { variety: 'Nigerian English' });
    expect(p.user).toMatch(/^The text is written in Nigerian English\. .*are not signs/);
    expect(judgePrompt('x').user.startsWith('Signs to look for')).toBe(true);
  });
  it('passes the variety through to the model', async () => {
    let asked = '';
    await judge('Kindly revert with the figures.', async (req) => { asked = req.user; return '{"flags":[]}'; }, { variety: 'Ghanaian English' });
    expect(asked).toMatch(/written in Ghanaian English/);
  });
});

describe('american readers style', () => {
  const hits = (t: string, o = {}) => lint(t, { profile: americanReaders(o) }).findings.filter((f) => f.origin === 'profile');
  it('marks wording American readers may find unusual, as weak advice that never fails a check', () => {
    const t = 'Kindly revert to me by Friday. We will delve into the matter, do the needful and prepone the meeting. The updation is due as at 31 March. We discussed about it.';
    const found = hits(t);
    expect(found.map((f) => f.ruleId.split(':')[1])).toEqual(['kindly', 'revert', 'delve', 'do-the-needful', 'prepone', 'updation', 'as-at', 'discuss-about']);
    for (const f of found) {
      expect(f.severity).toBe('weak');
      expect(f.group).toBe('house style');
      expect(f.message).toMatch(/correct English.*not a sign of AI/);
    }
    expect(lint(t, { profile: americanReaders() }).counts.strong).toBe(0);
  });
  it('leaves ordinary uses alone', () => {
    expect(hits('Please be kindly to animals. The system reverted the change. As at the start, nothing.')).toHaveLength(0);
  });
  it('can leave items out, and merges with another style without losing its weight', () => {
    expect(hits('Kindly send it.', { except: ['kindly'] })).toHaveLength(0);
    const both = mergeProfiles('house', marketingStyle({ fx: false, british: false }), americanReaders());
    const f = lint('We will delve into a seamless plan.', { profile: both }).findings.filter((x) => x.origin === 'profile');
    expect(f.find((x) => x.text === 'delve')?.severity).toBe('weak');
    expect(f.find((x) => x.text.toLowerCase().startsWith('seamless'))?.severity).toBe('strong');
  });
  it('treats a severity it does not know, from a JSON style, as strong', () => {
    const r = lint('foo bar', { profile: { name: 'x', constructions: [{ id: 'foo', pattern: 'foo', severity: 'loud' as never }] } });
    expect(r.findings[0]!.severity).toBe('strong');
  });
});
