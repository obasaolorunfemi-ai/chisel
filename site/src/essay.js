// Essay pages: arrow buttons for horizontal timelines, and close the contents dropdown after a jump.
for (const tl of document.querySelectorAll('.timeline')) {
  const track = tl.querySelector('.tl-track');
  const [back, next] = tl.querySelectorAll('.tl-btn');
  const step = () => track.querySelector('.tl-item')?.getBoundingClientRect().width ?? 280;
  const sync = () => {
    back.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
  };
  for (const b of [back, next]) b.addEventListener('click', () => track.scrollBy({ left: Number(b.dataset.tl) * step() * 2, behavior: 'smooth' }));
  track.addEventListener('scroll', sync, { passive: true });
  addEventListener('resize', sync);
  sync();
}
for (const toc of document.querySelectorAll('.essay-toc')) {
  toc.addEventListener('click', (e) => { if (e.target.closest('a')) toc.open = false; });
}
