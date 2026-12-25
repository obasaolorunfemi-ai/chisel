// Every page. The menus are native dropdowns. Here they close each other, and close on Escape, on a click elsewhere, and once a link is chosen.
const menus = [...document.querySelectorAll('.top details')];
const close = (except) => menus.forEach((m) => { if (m !== except) m.open = false; });
menus.forEach((m) => m.addEventListener('toggle', () => { if (m.open) close(m); }));
document.addEventListener('click', (e) => { if (!e.target.closest('.top details') || e.target.closest('.top details a')) close(); });
document.addEventListener('keydown', (e) => {
  const open = e.key === 'Escape' && menus.find((m) => m.open);
  if (open) { close(); open.querySelector('summary').focus(); }
});
