// The home page: the changing word on the card, the menus and the small demo. Everything reads without it.
import '/menu.js';
import { WORDS, sizeOf } from '/words.js';

const $ = (id) => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)');

// The word on the red card. It fades out, changes, fades back in, and the reply follows. It never waits for a pointer.
const card = $('card'), word = $('word'), reply = $('reply'), year = $('year'), source = $('source');
const REPLIES = ['It is normal', 'Your English is not a mistake'];
let at = 0, timer;
const show = () => {
  const w = WORDS[at];
  word.textContent = w.word.replace(' ', '\n');
  word.style.fontSize = `${sizeOf(w.word)}cqw`;
  reply.textContent = REPLIES[at % 2];
  year.textContent = w.year;
  year.classList.toggle('long', w.year.length > 6);
  source.href = w.url;
  source.setAttribute('aria-label', `First known use of ${w.word}: ${w.year}. Source: Merriam-Webster`);
};
const wait = (ms, next) => { timer = setTimeout(next, ms); };
const play = () => wait(2600, () => {
  card.classList.add('no-word', 'no-reply');
  wait(600, () => {
    at = (at + 1) % WORDS.length;
    show();
    card.classList.remove('no-word');
    wait(700, () => { card.classList.remove('no-reply'); play(); });
  });
});
const start = () => { clearTimeout(timer); card.classList.remove('no-word', 'no-reply'); if (!still.matches) play(); };
still.addEventListener('change', start);
start();

// The list of words has a page of its own now. Old links to it still work.
if (location.hash === '#words') location.replace('/words/');

// "Normal for me", shown on one word.
const mine = $('mine');
mine.addEventListener('click', () => {
  const on = mine.dataset.on !== 'yes';
  mine.dataset.on = on ? 'yes' : 'no';
  mine.textContent = on ? 'Mark it again' : 'Normal for me';
  $('mine-said').textContent = on ? '“delve” will not be marked again' : '“delve” is marked';
});
