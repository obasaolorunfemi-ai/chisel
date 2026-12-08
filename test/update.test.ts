import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { applyFixes, createChisel, lint, marketingStyle, hashPack, verifyPack, DEFAULT_PACK, OFFICIAL_PACK_URL, type Rulepack } from '../src/index.js';
import { fileStorage } from '../src/node.js';
// @ts-expect-error plain script, no types
import { withAuto } from '../scripts/auto-rules.mjs';
// @ts-expect-error plain script, no types
import { decide, isCovered, watchedPhrases, LIMITS } from '../scripts/update-rules.mjs';
// @ts-expect-error plain data, no types
import { pack as written } from '../packs/default.src.mjs';

describe('long dashes', () => {
  it('are fixed to a comma, spaced or not', () => {
    for (const t of ['We tried — and failed.', 'We tried—and failed.']) {
      expect(applyFixes(t, lint(t)).text).toBe('We tried, and failed.');
    }
  });
  it('are left alone at the start of a line and in a table cell', () => {
    expect(lint('— Ada Lovelace').findings).toHaveLength(0);
    expect(lint('| — | none |').findings).toHaveLength(0);
  });
  it('are all flagged when a house bans them', () => {
    const r = lint('— Ada. We tried — once.', { profile: marketingStyle({ noLongDashes: true }) });
    expect(r.findings.filter((f) => f.ruleId.endsWith('long-dash'))).toHaveLength(2);
  });
});

describe('how many repeats count as strong', () => {
  const twice = 'It is not just fast, but cheap. It is not just small, but light.';
  const sev = (t: string) => lint(t).findings.filter((f) => f.ruleId === 'negative-parallelism').map((f) => f.severity);
  it('is two in a short text, and more in a long one', () => {
    expect(sev(twice)).toEqual(['strong', 'strong']);
    expect(sev(twice + ' The mill opened and the town grew around it.'.repeat(300))).toEqual(['weak', 'weak']);
  });
});

describe('habits added in 0.2.0', () => {
  const ids = (t: string) => lint(t).findings.map((f) => f.ruleId);
  it('catches praise for the question, staged pauses, stacked hedges and chat markers', () => {
    expect(ids('Great question! The fee is two percent.')).toContain('sycophantic-opener');
    expect(ids('Here is the thing: it costs more.')).not.toContain('engagement-hook');
    expect(ids("Here's the thing: it costs more.")).toContain('engagement-hook');
    expect(ids('This could potentially help.')).toContain('stacked-hedge');
    expect(ids('Sales rose.citeturn0search3')).toContain('citation-residue');
    expect(ids("In today's fast paced world, speed counts.")).toContain('todays-world');
  });
  it('shortens padding only where the shorter words fit', () => {
    const t = 'Due to the fact that it rained, we stayed.';
    expect(applyFixes(t, lint(t)).text).toBe('Because it rained, we stayed.');
  });
});

describe('what the weekly update may do', () => {
  const box = (words: string) => `==Content==\n===A===\n{{tmbox|text=Words to watch: {{strong|${words}}}}}\n==Edit summaries==\n{{tmbox|text=Words to watch: {{strong|''never taken''}}}}`;
  it('reads only plain phrases from the boxes about prose', () => {
    const got = watchedPhrases(box("''shapes/marks the future''<ref>x ''not this''</ref>, ''in a [place]'', ''a/b or c/d here'', ''deeply rooted'' (as a verb), ''shaping the''"));
    expect([...got].sort()).toEqual(['deeply rooted', 'marks the future', 'shapes the future']);
  });
  it('never widens a rule a person has narrowed', () => {
    for (const phrase of ['let me know', 'would you like', 'deeply rooted', 'is a reminder', 'more detailed breakdown', 'social media presence', 'several sources', 'stands as', 'symbolizing']) {
      expect(isCovered(lint, written, phrase), phrase).toBe(true);
    }
    expect(isCovered(lint, written, 'zorblax reshaping')).toBe(false);
  });
  const many = (extra: string[]) => new Set([...Array.from({ length: LIMITS.minFound }, (_, i) => `known phrase ${'x'.repeat(i + 1)}`), ...extra]);
  const base = { covered: (p: string) => p.startsWith('known'), rate: (p: string) => (p === 'in the end' ? 0.4 : 0), now: new Date('2027-01-04T06:00:00Z') };
  it('adds a settled phrase, refuses a common one, and ignores one that appeared this week', () => {
    const out = decide({ ...base, latest: many(['quietly reshaping', 'in the end', 'added yesterday']), settled: many(['quietly reshaping', 'in the end']), auto: {} });
    expect(out.added.map((p: { phrase: string }) => p.phrase)).toEqual(['quietly reshaping']);
    expect(out.auto.refused.map((p: { phrase: string }) => p.phrase)).toEqual(['in the end']);
  });
  it('drops a phrase only when both copies of the guide have lost it, and stops if the guide looks broken', () => {
    const auto = { phrases: [{ phrase: 'old phrase' }] };
    expect(decide({ ...base, latest: many([]), settled: many(['old phrase']), auto }).removed).toHaveLength(0);
    expect(decide({ ...base, latest: many([]), settled: many([]), auto }).removed).toHaveLength(1);
    expect(() => decide({ ...base, latest: new Set(['x']), settled: many([]), auto })).toThrow(/Nothing was changed/);
  });
  it('turns watched phrases into one weak rule that can never fail a check, and verifies', async () => {
    const p = withAuto(written, { checkedAt: '2027-01-04T06:00:00.000Z', phrases: [{ phrase: 'quietly reshaping' }] }) as Rulepack;
    p.hash = await hashPack(p);
    expect((await verifyPack(p)).ok).toBe(true);
    expect(p.version).toBe('2027.01.04');
    const r = lint('It is quietly reshaping trade. It is quietly reshaping banks. It is quietly reshaping farms.', { pack: p, now: new Date('2027-01-05') });
    expect(r.findings).toHaveLength(3);
    expect(r.ok).toBe(true);
    expect(r.findings.every((f) => !f.fixable)).toBe(true);
  });
});

describe('updating by itself', () => {
  const newer = async () => {
    const p = withAuto(written, { checkedAt: '2027-01-04T06:00:00.000Z', phrases: [{ phrase: 'zorblax rising' }] }) as Rulepack;
    p.hash = await hashPack(p);
    return p;
  };
  const counting = (body: string, calls: string[]) => (async (url: string) => { calls.push(url); return new Response(body); }) as unknown as typeof fetch;

  it('asks the official address without being told to, once, however often it lints', async () => {
    const calls: string[] = [];
    const c = createChisel({ fetch: counting(JSON.stringify(await newer()), calls) });
    await c.refresh();
    for (let i = 0; i < 5; i++) c.lint('A zorblax rising.', { now: new Date('2027-01-06') });
    await c.refresh();
    expect(calls).toEqual([OFFICIAL_PACK_URL]);
    expect(c.lint('A zorblax rising.').findings).toHaveLength(1);
  });
  it('can be turned off', async () => {
    const calls: string[] = [];
    const c = createChisel({ refreshUrl: false, fetch: counting('{}', calls) });
    await c.refresh(true);
    c.lint('x', { now: new Date('2027-06-01') });
    expect(calls).toEqual([]);
    expect(c.pack).toBe(DEFAULT_PACK);
  });
  it('keeps the fetched pack in a file for the next run', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'chisel-'));
    try {
      const storage = fileStorage(join(dir, 'deep', 'pack.json'));
      const calls: string[] = [];
      await createChisel({ storage, fetch: counting(JSON.stringify(await newer()), calls) }).refresh();
      const again = createChisel({ storage, fetch: counting('{}', calls) });
      await again.ready;
      expect(again.pack.version).toBe('2027.01.04');
      expect(calls).toHaveLength(1);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
