// The home page: the changing word on the card, the menus and the small demo. Everything reads without it.
import '/menu.js';
import { TURNS, eraOf, widthOf } from '/words.js';

const $ = (id) => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)');

// The word card. Every word brings the design of the time it was first used: the picture crosses over while the word changes.
const card = $('card'), word = $('word'), reply = $('reply'), year = $('year'), source = $('source');
const looks = [...card.querySelectorAll('.look')];
const REPLIES = ['It is normal', 'Your English is not a mistake'];
let at = 0, top = 0, era = 'old', timer;
const show = () => {
  const w = TURNS[at];
  card.classList.replace(`e-${era}`, `e-${eraOf(w)}`);
  era = eraOf(w);
  word.textContent = w.word.replace(' ', '\n');
  word.style.setProperty('--n', widthOf(w.word));
  reply.textContent = REPLIES[at % 2];
  year.textContent = w.year;
  year.classList.toggle('long', w.year.length > 6);
  source.href = w.url;
  source.setAttribute('aria-label', `First known use of ${w.word}: ${w.year}. Source: Merriam-Webster`);
};
const paint = (w) => {
  if (eraOf(w) === era) return;
  looks[1 - top].className = `look e-${eraOf(w)}`;
  void looks[1 - top].offsetWidth; // start from hidden, then fade
  looks[top].classList.remove('on'); looks[1 - top].classList.add('on');
  top = 1 - top;
};
const wait = (ms, next) => { timer = setTimeout(next, ms); };
// The next period's type is fetched while the current word is still showing.
const ready = (w) => { const probe = document.createElement('i'); probe.className = `e-${eraOf(w)}`; card.append(probe); const type = getComputedStyle(probe).getPropertyValue('--display').split(',')[0]; probe.remove(); return document.fonts.load(`40px ${type}`, w.word).catch(() => {}); };
const play = () => { const next = TURNS[(at + 1) % TURNS.length], type = ready(next); wait(2600, async () => {
  await type;
  card.classList.add('no-word', 'no-reply');
  wait(420, () => {
    paint(next);
    at = (at + 1) % TURNS.length;
    show();
    wait(330, () => { card.classList.remove('no-word'); wait(650, () => { card.classList.remove('no-reply'); play(); }); });
  });
}); };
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
