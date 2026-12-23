// Essay pages: timelines that move on their own (with pause, arrows, and respect for reduced motion),
// and a contents dropdown that closes after a jump.
const still = matchMedia('(prefers-reduced-motion: reduce)');
for (const tl of document.querySelectorAll('.timeline')) {
  const track = tl.querySelector('.tl-track');
  const play = tl.querySelector('.tl-play');
  const [back, next] = tl.querySelectorAll('.tl-btn[data-tl]');
  const step = () => track.querySelector('.tl-item')?.getBoundingClientRect().width ?? 272;
  const atEnd = () => track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
  const sync = () => {
    back.disabled = track.scrollLeft <= 2;
    next.disabled = atEnd();
  };
  let paused = still.matches, held = false, visible = false;
  const setPaused = (p) => {
    paused = p;
    play.setAttribute('aria-pressed', String(p));
    play.setAttribute('aria-label', p ? 'Play the timeline' : 'Pause the timeline');
    play.textContent = p ? 'Play' : 'Pause';
  };
  setPaused(paused);
  play.addEventListener('click', () => setPaused(!paused));
  for (const b of [back, next]) b.addEventListener('click', () => { setPaused(true); track.scrollBy({ left: Number(b.dataset.tl) * step() * 2 }); });
  // Hold still while the reader is pointing at, touching or tabbing through it.
  for (const [on, off] of [['pointerenter', 'pointerleave'], ['focusin', 'focusout']]) {
    tl.addEventListener(on, () => { held = true; });
    tl.addEventListener(off, () => { held = false; });
  }
  track.addEventListener('touchstart', () => setPaused(true), { passive: true });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.4 }).observe(track);
  setInterval(() => {
    if (paused || held || !visible || document.hidden) return;
    if (atEnd()) track.scrollTo({ left: 0 });
    else track.scrollBy({ left: step() });
  }, 3500);
  track.addEventListener('scroll', sync, { passive: true });
  addEventListener('resize', sync);
  sync();
}
for (const toc of document.querySelectorAll('.essay-toc')) {
  toc.addEventListener('click', (e) => { if (e.target.closest('a')) toc.open = false; });
}
