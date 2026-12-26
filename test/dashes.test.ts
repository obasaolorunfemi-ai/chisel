import { describe, expect, it } from 'vitest';
import { applyFixes, findEmDashes, lint, removeEmDashes } from '../src/index.js';

const out = (t: string, format: 'plain' | 'markdown' = 'plain') => removeEmDashes(t, { format }).text;

describe('taking em dashes out', () => {
  it.each([
    ['We tried — once.', 'We tried, once.'],
    ['We tried—once.', 'We tried, once.'],
    ['We tried -- once.', 'We tried, once.'],
    ['We tried &mdash; once.', 'We tried, once.'],
    ['The bus was late — we walked home.', 'The bus was late. We walked home.'],
    ['The best part of all — it is free.', 'The best part of all: it is free.'],
    ['When the bus is late — we walk home.', 'When the bus is late, we walk home.'],
    ['We sold three things — rice, beans and fish.', 'We sold three things: rice, beans and fish.'],
    ['My sister — the doctor — came home.', 'My sister, the doctor, came home.'],
    ['My brothers — Ade, Tunde and Femi — came home.', 'My brothers (Ade, Tunde and Femi) came home.'],
    ['Step 1 — Open the app.', 'Step 1: Open the app.'],
    ['LAGOS, Nigeria — Traders say prices fell.', 'LAGOS, Nigeria: Traders say prices fell.'],
    ['Buses, taxis, bikes — they all stopped.', 'Buses, taxis, bikes: they all stopped.'],
    ['The bill — 120,000 naira — was paid.', 'The bill, 120,000 naira, was paid.'],
    ['Open 2018—2021 only.', 'Open 2018 to 2021 only.'],
    ['“We tried,” — he said.', '“We tried,” he said.'],
    ['“But I—” she began.', '“But I...” she began.'],
    ['Know thyself.\n— Socrates', 'Know thyself.\nSocrates'],
    ['And then —\n', 'And then.\n'],
    ['We tried —\nand failed.', 'We tried,\nand failed.'],
    ['| Ada | — |', '| Ada | - |'],
  ])('%j becomes %j', (a, b) => expect(out(a)).toBe(b));

  it('leaves hyphens, ranges, flags, rules, code and links alone', () => {
    for (const t of ['a well-known man', 'Pages 10–12', 'Run it with --fix today', 'x\n---\ny', 'See https://example.com/a--b now']) expect(out(t)).toBe(t);
    expect(out('Use `a — b` here.\n\n```\nx — y\n```', 'markdown')).toBe('Use `a — b` here.\n\n```\nx — y\n```');
  });
  it('leaves none behind, and changes no words', () => {
    const t = 'One — two — three — four. (— five) — "six" — seven—\n\n- — eight\n> — nine\n\nTen — — eleven ― twelve.';
    const r = removeEmDashes(t, { format: 'plain' });
    expect(r.text).not.toMatch(/[—―]/);
    expect(findEmDashes(r.text)).toEqual([]);
    const words = (s: string) => s.toLowerCase().match(/[a-z]+/g);
    expect(words(r.text)).toEqual(words(t));
  });
  it('gives the same result from the ordinary fixes, next to another fix', () => {
    const fix = (t: string) => applyFixes(t, lint(t, { format: 'plain' })).text;
    expect(fix('The bus was late — we walked home.')).toBe('The bus was late. We walked home.');
    expect(fix('My brothers — Ade, Tunde and Femi — came home.')).toBe('My brothers (Ade, Tunde and Femi) came home.');
    const t = 'My brothers — Ade, Tunde and Femi — came home.', r = lint(t, { format: 'plain' });
    expect(applyFixes(t, { findings: r.findings.slice(0, 1) }).text).not.toContain('(');
  });
  it('stays quick', () => { const t = Date.now(); out('We tried — once and '.repeat(20000)); out('— '.repeat(50000)); expect(Date.now() - t).toBeLessThan(3000); });
});
