import { describe, expect, it } from 'vitest';
import { applyFixes, lint, punctuationCheck, DEFAULT_PACK } from '../src/index.js';
import { stemOf } from '../src/own.js';
// @ts-expect-error plain script
import { syncWords } from '../scripts/word-list.mjs';

const dashes = (t: string) => lint(t, { format: 'plain' }).findings.filter((f) => f.ruleId === 'spaced-em-dash');
const slips = (t: string) => lint(t, { format: 'plain', include: [], profile: punctuationCheck() }).findings.map((f) => f.ruleId.split(':')[1]);

describe('em dashes', () => {
  it.each(['We tried — once.', 'We tried—once.', 'We tried – once.', 'We tried -- once.', 'We tried--once.', '“We tried,” — he said.', 'We tried **hard** — once.', 'And then —\n'])('catches %j', (t) => expect(dashes(t)).toHaveLength(1));
  it.each(['Pages 10–12', '2018 – 2021', '--no-long-dashes', '— Ada', 'a well-known man', '| — |', 'x\n---\ny'])('leaves %j alone', (t) => expect(dashes(t)).toHaveLength(0));
  it('never calls them strong, however many there are', () => expect(dashes('We tried — once. '.repeat(30)).every((f) => f.severity === 'weak')).toBe(true));
  it('can put a comma there instead', () => { for (const t of ['We tried — once.', 'We tried – once.', 'We tried -- once.', 'We tried--once.']) expect(applyFixes(t, lint(t, { format: 'plain' })).text).toBe('We tried, once.'); });
});

describe('missing punctuation', () => {
  it('finds each slip', () => {
    expect(slips('I am writing to ask about the job that you posted last week')).toEqual(['no-end']);
    expect(slips('We waited. However the bus never came.')).toEqual(['opener-comma']);
    expect(slips('I dont know.')).toEqual(['apostrophe']);
    expect(slips('We ate rice,beans and fish.Then we left.')).toEqual(['no-space', 'no-space']);
    expect(slips('How are you getting home tonight.')).toEqual(['question']);
    expect(slips(`${'we went on and on '.repeat(12)}until it was dark.`)).toEqual(['run-on']);
  });
  it('leaves good writing, headings, lists and addresses alone', () => {
    expect(slips('A short heading\n\nWe waited. However, the bus never came. How you get home is your business.\n\n- one two three four five six seven eight nine ten eleven\n\nWrite to me@example.com or see www.example.com/a,b. We paid 1,000 naira.')).toEqual([]);
    expect(slips('Tell us what you think of the new bus route by writing to hello@example.com')).toEqual([]);
    expect(slips("They called the front desk twice and said they were Dan Air staff.'")).toEqual([]);
    expect(slips('He asked: “Will you be coming home for the holidays this year?”')).toEqual([]);
  });
  it('is only advice, and says it is no sign of AI', () => {
    const r = lint('I dont know.', { profile: punctuationCheck() });
    expect(r.ok).toBe(true);
    expect(r.findings[0]!.message).toContain('not a sign of AI');
  });
  it('stays quick on a long text with no punctuation', () => {
    const t = Date.now(); slips('word '.repeat(60000)); expect(Date.now() - t).toBeLessThan(3000);
  });
});

describe('the list of words older than ChatGPT', () => {
  const rule = (match: string[], group = 'watched phrases') => ({ ...DEFAULT_PACK.rules[0]!, id: 'x', group, kind: 'words' as const, status: 'active' as const, match });
  const run = (match: string[], phrases: object[]) => syncWords({ list: { words: [{ word: 'delve', year: 'before 1100' }, { word: 'garner', year: '1400s' }] }, pack: { ...DEFAULT_PACK, varieties: {}, rules: [rule(match)] }, auto: { phrases }, stemOf });
  it('adds a word only when it is in writing from before 2022, and drops one no rule lists', () => {
    const out = run(['delves', 'nestled', 'newcoinage', 'in connection to'], [{ phrase: 'nestled', rate: 0.004 }, { phrase: 'newcoinage', rate: 0 }]);
    expect(out.added.map((w: { word: string }) => w.word)).toEqual(['nestled']);
    expect(out.removed.map((w: { word: string }) => w.word)).toEqual(['garner']);
  });
});
