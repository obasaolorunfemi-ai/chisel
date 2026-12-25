import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
// @ts-expect-error the site's scripts are plain JavaScript
import { ERAS, eraOf, read, wordGroups, yearLinks } from '../site/src/words.js';

const list = JSON.parse(readFileSync(new URL('../packs/words.json', import.meta.url), 'utf8')).words;

describe('the words page', () => {
  it('shows every dated word with a sentence that has the word in it and a source that is not Wikipedia', () => {
    for (const w of read(list).filter((x: any) => !x.found)) {
      expect(w.quote, w.word).toBeTruthy();
      expect(w.quote.text).toContain(w.quote.form);
      expect(w.quote.url).not.toMatch(/wikipedia/);
    }
  });
  it('puts each word in the period of its first use', () => {
    const era = (year: string) => eraOf(read([{ word: 'test', year }])[0]);
    expect([era('before 1100'), era('1200s'), era('1400s'), era('1598'), era('1668'), era('1793'), era('1881'), era('1913'), era('1971'), era('1986'), era('1993')])
      .toEqual(['old', 'gothic-blue', 'gothic-green', 'wood', 'heavens', 'jasper', 'playbill', 'deco', 'rings', 'arcade', 'cup']);
  });
  it('gives a word added by the weekly job its own section, with no sentence', () => {
    const words = read([...list, { word: 'groundbreaking', found: 'Indian news', added: '2027-01-01' }]);
    expect(eraOf(words.at(-1))).toBe('now');
    expect(wordGroups(words)).toContain('id="years-now"');
    expect(yearLinks(words).match(/<a /g)).toHaveLength(ERAS.length);
  });
  it('drops a sentence that links anywhere else', () => {
    expect(read([{ ...list[0], quote: { ...list[0].quote, url: 'https://example.com/' } }])[0].quote).toBeNull();
    expect(read([{ ...list[0], quote: { ...list[0].quote, url: 'https://www.gutenberg.org.example.com/' } }])[0].quote).toBeNull();
  });
});
