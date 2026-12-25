// The words older than ChatGPT. The list is packs/words.json; the builder writes it in below, so every page has it before any script runs.
const LIST = /*{{LIST}}*/[];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// A sentence is shown only with a link to one of these places, wherever the list came from.
const PLACES = /^https:\/\/(?:www\.gutenberg\.org|bosworthtoller\.com|www\.presidency\.ucsb\.edu)\//;
const sentence = (q) => (q && [q.text, q.form, q.by, q.when].every((t) => typeof t === 'string' && t.length < 160) && q.text.includes(q.form) && PLACES.test(q.url) ? { text: q.text, form: q.form, by: q.by, when: q.when, url: q.url, modern: typeof q.modern === 'string' && q.modern.length < 120 ? q.modern : '' } : null);
const WIDTHS = /*{{WIDTHS}}*/{};
/** Only plain words with a readable date are ever shown, wherever the list came from. */
export const read = (list) => list.filter((w) => /^[a-z][a-z ]{2,30}$/.test(w.word) && (/^(?:before )?\d{3,4}s?$/.test(w.year ?? '') || w.found)).map((w) => ({
  word: w.word, year: w.year ?? 'before 2022', found: w.year ? null : w.found, quote: sentence(w.quote),
  url: w.year ? `https://www.merriam-webster.com/dictionary/${encodeURIComponent(w.entry || w.word)}` : 'https://github.com/obasaolorunfemi-ai/chisel/blob/main/docs/varieties.md',
}));
export const WORDS = read(LIST);
const age = (w) => (w.found ? 2021 : parseInt(w.year.replace(/\D/g, ''), 10) - (w.year.startsWith('before') ? 1 : 0));

/** The periods: a look in eras.css, the first year after it, its name, and where the look comes from. */
export const ERAS = [
  ['old', 1150, 'Before 1100', 'Hand copied in Old English, with plaited borders and red dots'],
  ['gothic-blue', 1300, 'The 1200s', 'Black letters, blue and gold, painted by hand'],
  ['gothic-red', 1400, 'The 1300s', 'The century of Chaucer, in red and gold'],
  ['gothic-green', 1500, 'The 1400s', 'The last great painted books, as printing begins'],
  ['wood', 1600, 'The 1500s', 'Printed pages with borders cut from wood'],
  ['heavens', 1700, 'The 1600s', 'Engraved charts of the stars, in the years of Milton'],
  ['jasper', 1800, 'The 1700s', 'White figures on blue stone, as on Wedgwood pottery'],
  ['playbill', 1900, 'The 1800s', 'Heavy wooden type, as on a theatre poster'],
  ['deco', 1950, '1900 to 1949', 'Gold on black, in the years of the first skyscrapers'],
  ['rings', 1980, '1950 to 1979', 'Warm rings and round letters'],
  ['arcade', 1990, 'The 1980s', 'A neon grid, as on an arcade screen'],
  ['cup', 2000, 'The 1990s', 'Teal and purple, as on a paper cup'],
  ['now', 3000, 'Before 2022', 'In writing by people from before ChatGPT'],
];
export const eraOf = (w) => ERAS.find(([, end]) => age(w) < end)[0];
/** Width of the longest line of a word, in ems of its period's type. eras.css divides by it so the word fills the card. */
export const widthOf = (word) => WIDTHS[word] ?? Math.max(...word.split(' ').map((p) => p.length)) * 0.68;

const quoted = (q) => {
  const at = q.text.indexOf(q.form);
  return `<blockquote cite="${esc(q.url)}"><p>${esc(q.text.slice(0, at))}<mark>${esc(q.form)}</mark>${esc(q.text.slice(at + q.form.length))}</p>${q.modern ? `<p class="modern">In modern English: ${esc(q.modern)}</p>` : ''}</blockquote><p class="origin"><a href="${esc(q.url)}${`#:~:text=${encodeURIComponent(q.text.split(' ').slice(-4).join(' ').replace(/[!?.]$/, ''))}`}" target="_blank" rel="noopener">${esc(q.by)}</a>, ${esc(q.when)}</p>`;
};
const slug = (w) => w.replace(/ /g, '-');
/** The words in their periods, oldest first. Each section wears the look of its time. */
export const wordGroups = (words) => ERAS.map(([id, , name, about]) => {
  const here = words.filter((w) => eraOf(w) === id).sort((a, b) => age(a) - age(b) || a.word.localeCompare(b.word));
  if (!here.length) return '';
  return `<section class="age e-${id}" id="years-${id}"><div class="age-in">
<div class="poster"><div class="face e-${id}"><div class="look on e-${id}"><i></i></div><h2 class="word w-era-${id}">${name.replace(/^(The|Before) /, '$1\n').replace(' to ', '\nto ')}</h2><p class="reply">${here.length} ${here.length === 1 ? 'word' : 'words'}</p></div><p class="about">${about}</p></div>
<ul class="olds">${here.map((w) => `<li id="${slug(w.word)}"><h3>${esc(w.word)}</h3><p class="first">First known use <a href="${esc(w.url)}" target="_blank" rel="noopener">${esc(w.year)}</a></p>${w.quote ? quoted(w.quote) : ''}</li>`).join('')}</ul>
</div></section>`;
}).join('\n');
/** The order on the home page: one word from each period in turn, so the card changes completely every time. */
export const TURNS = (() => {
  const rows = ERAS.map(([id]) => WORDS.filter((w) => eraOf(w) === id)).filter((r) => r.length), out = [];
  for (let i = 0; out.length < WORDS.length; i++) for (const r of rows) if (r[i]) out.push(r[i]);
  return out;
})();
/** Links to each period, for the row at the top of the words page. */
export const yearLinks = (words) => ERAS.filter(([id]) => words.some((w) => eraOf(w) === id)).map(([id, , name]) => `<a href="#years-${id}">${name}</a>`).join('');
