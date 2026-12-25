// The words older than ChatGPT. The list is packs/words.json; the builder writes it in below, so every page has it before any script runs.
const LIST = /*{{LIST}}*/[];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
/** Only plain words with a readable date are ever shown, wherever the list came from. */
export const read = (list) => list.filter((w) => /^[a-z][a-z ]{2,30}$/.test(w.word) && (/^(?:before )?\d{3,4}s?$/.test(w.year ?? '') || w.found)).map((w) => ({
  word: w.word, year: w.year ?? 'before 2022', found: w.year ? null : w.found,
  url: w.year ? `https://www.merriam-webster.com/dictionary/${encodeURIComponent(w.entry || w.word)}` : 'https://github.com/obasaolorunfemi-ai/chisel/blob/main/docs/varieties.md',
}));
export const WORDS = read(LIST);
const age = (w) => (w.found ? 2021 : parseInt(w.year.replace(/\D/g, ''), 10) - (w.year.startsWith('before') ? 1 : 0));
const AGES = [['Before 1500', 0, 1500], ['1500 to 1699', 1500, 1700], ['The 1700s', 1700, 1800], ['The 1800s', 1800, 1900], ['Since 1900', 1900, 3000]];
/** The words grouped by when they were first used, oldest first. */
export const wordGroups = (words) => AGES.map(([name, from, to]) => {
  const here = words.filter((w) => age(w) >= from && age(w) < to).sort((a, b) => age(a) - age(b) || a.word.localeCompare(b.word));
  return here.length ? `<section class="age"><h2>${name}<span>${here.length} ${here.length === 1 ? 'word' : 'words'}</span></h2><ul>${here.map((w) => `<li><a href="${esc(w.url)}" target="_blank" rel="noopener"><strong>${esc(w.word)}</strong><span>${esc(w.year)}</span></a></li>`).join('')}</ul></section>` : '';
}).join('\n');
// Width of each word in Newsreader, in hundredths of the type size, so every word fills the card. Two word phrases take two lines.
const WIDE = { delve: 223, tapestry: 345, testament: 419, intricate: 347, interplay: 374, meticulous: 459, garner: 271, bolster: 288, underscore: 468, vibrant: 307, pivotal: 291, boasts: 268, emphasizing: 528, enduring: 380, crucial: 277, valuable: 351, landscape: 419, align: 201, with: 190, enhance: 353, foster: 238, highlighting: 499, showcase: 397, additionally: 501, robust: 270, deep: 206, dive: 178, seamless: 366, cutting: 294, edge: 195, game: 226, changer: 334, multifaceted: 525, nuanced: 362, paradigm: 401, transformative: 621, leveraging: 426, synergy: 330, holistic: 299, streamline: 438, elucidate: 377, cornerstone: 501, reimagine: 414, empower: 396, harness: 321, realm: 238, poised: 277, myriad: 301 };
/** Type size for a word on the card, in cqw. */
export const sizeOf = (word) => Math.min(word.includes(' ') ? 15.5 : 19, 53.5 / (Math.max(...word.split(' ').map((w) => WIDE[w] ?? w.length * 48)) / 100)).toFixed(2);
