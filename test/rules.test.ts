import { describe, expect, it } from 'vitest';
import { lint, DEFAULT_PACK } from '../src/index.js';

const ids = (t: string, o = {}) => lint(t, o).findings.map((f) => f.ruleId);

describe('things no person writes on purpose', () => {
  it('finds the chatbot talking to its user', () => {
    const r = lint('Certainly! Here is a revised version of your paragraph. I hope this helps, and let me know if you want more.');
    expect(r.ok).toBe(false);
    expect(r.counts.unambiguous).toBeGreaterThanOrEqual(2);
    expect(ids('Of course, I can do that.\nAs an AI language model I cannot.')).toContain('chat-leftover');
  });
  it('finds unfilled placeholders and fake example links', () => {
    expect(ids('Contact [Name] at [insert company] by 2025-xx-xx, see https://example.com/source1')).toEqual(expect.arrayContaining(['placeholder-text']));
  });
  it('finds tracking tags and internal citation markers', () => {
    const r = lint('Source: https://site.org/a?utm_source=chatgpt.com and :contentReference[oaicite:1]{index=1} and 【4:0†source】');
    expect(r.findings.filter((f) => f.severity === 'unambiguous').length).toBe(3);
  });
});

describe('plain text and Markdown', () => {
  it('flags Markdown marks only when the text is meant to be plain', () => {
    const t = '**Key point** is here.\n\n## Heading\n\nbody';
    expect(ids(t, { format: 'plain' })).toContain('markdown-in-plain');
    expect(ids(t, { format: 'markdown' })).not.toContain('markdown-in-plain');
  });
  it('leaves code alone in Markdown', () => {
    expect(ids('Use `delve` and then\n```\nthe pivotal tapestry testament robust\n```\nend')).toEqual([]);
  });
});

describe('stock phrases and sentence shapes', () => {
  it('finds inflated significance and vague attribution', () => {
    const t = 'The founding marked a pivotal moment. It stands as a testament to local resolve. Experts argue it shaped discussions about trade.';
    const r = lint(t);
    expect(r.findings.map((f) => f.group)).toEqual(expect.arrayContaining(['inflated significance', 'vague wording']));
    // Both are weak: as strong signs they fired on more than 2% of human news from before 2022 in some kinds of English.
    for (const id of ['significance-stock', 'vague-attribution']) expect(r.findings.find((f) => f.ruleId === id)?.severity).toBe('weak');
  });
  it('finds the despite challenges ending', () => {
    expect(ids('Despite its many challenges, the town continues to thrive.')).toContain('challenges-outline');
  });
  it('treats one "not just X but Y" as weak and two as strong', () => {
    const one = lint('It is not just a tool, but a habit.');
    expect(one.findings.every((f) => f.severity === 'weak')).toBe(true);
    expect(one.ok).toBe(true);
    const two = lint('It is not just a tool, but a habit. The firm is not only fast but also careful.');
    expect(two.findings.some((f) => f.severity === 'strong')).toBe(true);
  });
  it('flags "serves as" and "boasts", weak alone', () => {
    const r = lint('The hall serves as a venue and boasts a large stage.');
    expect(r.findings.length).toBeGreaterThanOrEqual(2);
  });
});

describe('vocabulary only counts in density', () => {
  it('one stray word is weak and does not fail the text', () => {
    const r = lint('The report was meticulous about costs, and nothing else in it was out of the ordinary for a report of its size and age.');
    expect(r.ok).toBe(true);
    expect(r.findings.every((f) => f.severity === 'weak')).toBe(true);
  });
  it('several different words close together are the sign', () => {
    const r = lint('This vibrant tapestry is a testament to robust, meticulous work that will bolster pivotal growth.');
    expect(r.ok).toBe(false);
    expect(r.vocabulary.distinct).toBeGreaterThanOrEqual(3);
  });
});

describe('what Chisel must not flag', () => {
  const human = [
    'The committee met on Tuesday. Revenue was 4.2 million naira, up 8 percent. Nobody liked the second option, so we dropped it.',
    'Honestly, I think the plan is fine, but the timeline is tight. We need two more people, or we cut the launch date. Your call.',
    'In the 1990s the port handled mostly palm oil. Today it handles containers, and the queue at the gate is the main complaint.',
    'The study found no effect (p = 0.41). We report the confidence interval and the raw counts, because the sample was small.',
    'Furthermore, the regression is consistent with the theory; moreover, the residuals are well behaved. However, the sample is small.',
  ];
  for (const t of human) it(`passes ordinary writing: ${t.slice(0, 40)}`, () => {
    const r = lint(t);
    expect(r.ok).toBe(true);
    expect(r.counts.strong + r.counts.unambiguous).toBe(0);
  });
  it('does not flag the signs the field guide calls ineffective', () => {
    const t = 'Additionally the paper is polished and the grammar is perfect. It is formal and bland, with citations [1] and a sudden change of tone.';
    expect(lint(t).ok).toBe(true);
  });
});

describe('statuses, eras and reports', () => {
  it('skips candidate and retired rules unless asked', () => {
    expect(lint('We should leverage and prioritize the steady, dependable path.').findings.length).toBe(0);
    expect(lint('We should leverage and prioritize the steady, dependable path.', { include: ['candidate'] }).findings.length).toBeGreaterThan(0);
  });
  it('skips signs that did not exist yet when linting old text', () => {
    const t = 'He maintains a strong digital presence and is widely associated with the project.';
    expect(ids(t)).not.toEqual([]);
    expect(ids(t, { asOf: '2020-01' })).toEqual([]);
  });
  it('reports offsets that point into the original text', () => {
    const t = 'Line one.\nIt stands as a testament to resolve.';
    const f = lint(t).findings[0]!;
    expect(t.slice(f.start, f.end)).toBe(f.text);
    expect(f.line).toBe(2);
  });
  it('says what it compared against and never gives a score', () => {
    const r = lint('Plain sentence about nothing in particular here.');
    expect(r.comparedWith).toContain('chisel-default');
    expect(JSON.stringify(r)).not.toMatch(/human score|ai score|probability/i);
    expect(r.summary).toMatch(/does not mean a person wrote it/);
  });
  it('warns when the pack is old', () => {
    const r = lint('Some text.', { now: new Date('2027-06-01') });
    expect(r.pack.stale).toBe(true);
    expect(r.warnings.join(' ')).toMatch(/days ago/);
  });
  it('has no hyphens or dashes in what it tells people', () => {
    for (const rule of DEFAULT_PACK.rules) expect(`${rule.message} ${rule.sign}`).not.toMatch(/[–—]| - /);
  });
});

describe('speed', () => {
  it('lints a long text quickly, including crafted text', () => {
    const long = 'It is not just a very long sentence with many words but '.repeat(4000) + 'x'.repeat(50000);
    const t0 = Date.now();
    lint(long);
    expect(Date.now() - t0).toBeLessThan(3000);
  });
});
