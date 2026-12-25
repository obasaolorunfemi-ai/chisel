// Essay pages: the timeline moves on by itself and starts again at the end, and the contents list closes after a jump.
import '/menu.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');
for (const track of document.querySelectorAll('.tl-track')) {
  let held = false, visible = false;
  // It holds while someone points at it, touches it or tabs through it.
  for (const [on, off] of [['pointerenter', 'pointerleave'], ['focusin', 'focusout'], ['touchstart', 'touchend']]) {
    track.addEventListener(on, () => { held = true; }, { passive: true });
    track.addEventListener(off, () => { held = false; }, { passive: true });
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.4 }).observe(track);
  setInterval(() => {
    if (still.matches || held || !visible || document.hidden) return;
    if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 2) track.scrollTo({ left: 0 });
    else track.scrollBy({ left: track.querySelector('.tl-item').getBoundingClientRect().width });
  }, 3500);
}
for (const toc of document.querySelectorAll('.toc')) toc.addEventListener('click', (e) => { if (e.target.closest('a')) toc.open = false; });
