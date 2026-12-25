// One script for every page. Each part runs only where its elements are. The checker uses the same library people install,
// and nothing typed or opened in it is sent anywhere.
import { lint, applyFixes, marketingStyle, americanReaders, createDismissals, dismissalFor, refreshPack, DEFAULT_PACK } from '/lib/index.js';

const $ = (id) => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};

// The checker, on /check/
if ($('draft')) {
  const draft = $('draft'), marked = $('marked'), notes = $('notes'), summary = $('summary');
  const fix = $('fix'), restore = $('restore'), clear = $('clear'), house = $('house'), american = $('american'), english = $('variety');
  const switches = [...document.querySelectorAll('.switches input')];
  const RANK = { unambiguous: 3, strong: 2, weak: 1 };
  const LABEL = { unambiguous: 'Unambiguous', strong: 'Strong', weak: 'Weak' };
  const SAMPLE = draft.defaultValue;
  // Page text carries no hyphens or long dashes.
  const plain = (s) => s.replace(/"-ing"/g, '“ing”').replace(/\s*[—–]\s*/g, ', ');
  // What this person said is normal for them, kept in this browser only. A browser may refuse storage; then it lasts until the page closes.
  let storage;
  try { storage = localStorage; } catch { /* blocked */ }
  const mine = createDismissals({ storage });
  let pack = DEFAULT_PACK;
  let before = null;

  // A finding shows when the switch that covers its group is on. The two house styles are switches of their own.
  const styles = () => [house.checked && marketingStyle(), american.checked && americanReaders()].filter(Boolean);
  const styleOf = (f) => f.ruleId.split(':')[0];
  const check = () => {
    const variety = english.value || undefined;
    const full = lint(draft.value, { pack, format: 'plain', variety, dismissed: mine.list });
    // Each house style is checked on its own (no rules, only the style), so its findings keep its name for the switch counts.
    for (const profile of styles()) {
      const extra = lint(draft.value, { pack, format: 'plain', include: [], profile, dismissed: mine.list });
      full.findings.push(...extra.findings);
      full.dismissed = (full.dismissed ?? 0) + (extra.dismissed ?? 0);
    }
    full.findings.sort((a, b) => a.start - b.start || RANK[b.severity] - RANK[a.severity]);
    const groups = new Set(switches.filter((s) => s.checked && s.dataset.groups).flatMap((s) => s.dataset.groups.split('|')));
    // A newer pack may bring a family of signs this page has no switch for. It goes with the model habits.
    const known = new Set(switches.flatMap((s) => (s.dataset.groups ?? '').split('|')));
    const findings = full.findings.filter((f) => (f.origin === 'profile' ? true : groups.has(known.has(f.group) ? f.group : 'AI vocabulary')));
    const count = (level) => findings.filter((f) => f.severity === level).length;
    for (const s of switches) {
      const n = full.findings.filter((f) => (s.dataset.groups ? f.origin !== 'profile' && s.dataset.groups.split('|').includes(f.group) : f.origin === 'profile' && styleOf(f) === s.dataset.style)).length;
      const found = s.closest('li').querySelector('.found');
      if (found) found.textContent = !s.checked ? 'Switched off.' : `${n} in your writing now.`;
    }
    return { ...full, findings, counts: { unambiguous: count('unambiguous'), strong: count('strong'), weak: count('weak') } };
  };

  // Overlapping findings share one mark, which takes the strongest of them.
  const spans = (findings) => {
    const out = [];
    findings.map((f, i) => ({ ...f, i })).sort((a, b) => a.start - b.start || b.end - a.end).forEach((f) => {
      const last = out[out.length - 1];
      if (last && f.start < last.end) {
        last.end = Math.max(last.end, f.end);
        last.ids.push(f.i);
        if (RANK[f.severity] > RANK[last.severity]) last.severity = f.severity;
      } else out.push({ start: f.start, end: f.end, severity: f.severity, ids: [f.i] });
    });
    return out;
  };

  const select = (ids) => {
    document.querySelectorAll('.on').forEach((n) => n.classList.remove('on'));
    ids.forEach((i) => notes.children[i]?.classList.add('on'));
    marked.querySelectorAll('mark').forEach((m) => {
      if (m.dataset.ids.split(',').some((i) => ids.includes(Number(i)))) m.classList.add('on');
    });
  };

  const render = () => {
    const text = draft.value;
    const report = check();
    const findings = report.findings;

    const parts = [];
    let at = 0;
    for (const s of spans(findings)) {
      parts.push(text.slice(at, s.start));
      const m = el('mark', { className: `m-${s.severity}`, tabIndex: 0, title: `${LABEL[s.severity]} sign. Select to see why.` }, text.slice(s.start, s.end));
      m.dataset.ids = s.ids.join(',');
      const go = () => { select(s.ids); notes.children[s.ids[0]]?.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' }); };
      m.addEventListener('click', go);
      m.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      parts.push(m);
      at = s.end;
    }
    parts.push(text.slice(at));
    marked.replaceChildren(...parts);
    if (!text.trim()) marked.replaceChildren(el('span', { className: 'empty' }, 'Your writing will show here with its marks.'));

    const c = report.counts;
    for (const level of ['unambiguous', 'strong', 'weak']) $(`n-${level}`).textContent = c[level];
    summary.textContent = !text.trim()
      ? 'Paste some writing to check it.'
      : !findings.length
        ? (report.dismissed ? 'Nothing left to look at. You marked the rest as normal for you.' : 'No signs found. That does not tell you who wrote it.')
        : `${findings.length} ${findings.length === 1 ? 'mark' : 'marks'} to look at.`;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    $('words').textContent = `${words.toLocaleString('en-GB')} ${words === 1 ? 'word' : 'words'}`;

    notes.replaceChildren(...findings.map((f) => el('li', {},
      el('mark', { className: `level m-${f.severity}` }, LABEL[f.severity]),
      el('q', {}, f.text),
      el('p', {}, plain(f.message)),
      ...dismissButton(f))));
    if (!findings.length) notes.replaceChildren(el('li', { className: 'none' }, text.trim() ? 'Nothing to explain. A clean result does not mean a person wrote it.' : 'Reasons appear here once there is writing to check.'));

    fix.disabled = applyFixes(text, report, pack).applied.length === 0;
  };

  // "Normal for me": short wording is remembered as it is. For a whole sentence the kind of mark is, so no sentence is ever stored.
  const signOf = (id) => pack.rules.find((r) => r.id === id)?.sign ?? id.split(':').slice(1).join(' ').replace(/[-]/g, ' ');
  const nameOf = (d) => (d.text === undefined ? `This kind of mark (${plain(signOf(d.ruleId))})` : `“${d.text}”`);
  const dismissButton = (f) => {
    const d = dismissalFor(f);
    if (!d) return [];
    const b = el('button', { type: 'button', className: 'btn small normal' }, d.text === undefined ? 'Stop marking this kind' : 'Normal for me', el('span', { className: 'sr' }, `: ${f.text}`));
    b.addEventListener('click', () => {
      const at = [...notes.children].indexOf(b.closest('li'));
      mine.add(f);
      render();
      renderMine();
      $('mine-said').textContent = `${nameOf(d)} will not be marked again${mine.kept ? ' in this browser' : ' until you close this page'}.`;
      // The button is gone, so the keyboard moves to the next one, or to the list it was added to.
      (notes.children[Math.min(at, notes.children.length - 1)]?.querySelector('button') ?? $('mine').querySelector('summary')).focus({ preventScroll: true });
    });
    return [b];
  };
  const renderMine = () => {
    $('mine').hidden = !mine.list.length;
    $('mine-count').textContent = `${mine.list.length} remembered in this browser. Nothing is sent anywhere.`;
    if (!mine.kept) $('mine-count').textContent = `${mine.list.length} remembered until you close this page. Nothing is sent anywhere.`;
    $('mine-list').replaceChildren(...mine.list.map((d) => {
      const b = el('button', { type: 'button', className: 'btn small' }, 'Mark it again', el('span', { className: 'sr' }, `: ${nameOf(d)}`));
      b.addEventListener('click', () => {
        mine.remove(d);
        render();
        renderMine();
        $('mine-said').textContent = `${nameOf(d)} will be marked again.`;
        ($('mine').hidden ? $('h-why') : $('mine').querySelector('summary')).focus({ preventScroll: true });
      });
      return el('li', {}, el('span', {}, nameOf(d)), b);
    }));
  };
  $('mine-clear').addEventListener('click', () => {
    mine.clear();
    render();
    renderMine();
    $('mine-said').textContent = 'Forgotten. Everything will be marked again.';
    $('h-why').focus({ preventScroll: true });
  });
  // Another tab changed the list.
  addEventListener('storage', (e) => { if (e.key === 'chisel:dismissed' || e.key === null) { mine.reload(); render(); renderMine(); } });

  // Every change can be undone once: the text before it is kept.
  const replace = (next) => {
    before = draft.value;
    draft.value = next;
    restore.hidden = false;
    render();
  };

  let timer;
  draft.addEventListener('input', () => {
    before = null;
    restore.hidden = true;
    clearTimeout(timer);
    timer = setTimeout(render, 200);
  });
  switches.forEach((s) => s.addEventListener('change', render));
  english.addEventListener('change', render);
  fix.addEventListener('click', () => {
    const result = applyFixes(draft.value, check(), pack);
    if (result.applied.length) replace(result.text);
  });
  restore.addEventListener('click', () => {
    if (before === null) return;
    draft.value = before;
    before = null;
    restore.hidden = true;
    render();
  });
  clear.addEventListener('click', () => { replace(''); draft.focus(); });
  $('sample').addEventListener('click', () => replace(SAMPLE));

  // A text file is read in the page. It is never uploaded.
  $('file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2_000_000) { $('copied').textContent = 'That file is over 2 MB. Paste the part you want checked instead.'; return; }
    replace(await file.text());
    $('copied').textContent = `Opened ${file.name}.`;
  });
  $('copy-text').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(draft.value);
      $('copied').textContent = 'Copied your writing.';
    } catch {
      draft.select();
      $('copied').textContent = 'Selected. Copy it with your keyboard.';
    }
  });

  render();
  renderMine();

  // The rules update themselves. Ask this site for the current pack; only a verified, newer one is used. Nothing typed is sent.
  refreshPack({ url: new URL('/pack.json', location.href).href, current: DEFAULT_PACK }).then((r) => {
    if (!r.updated) return;
    pack = r.pack;
    render();
    renderMine();
  });
}

// The big before and after on the home page: the real fix from the library, not a written example.
const cut = document.querySelector('.cut');
if (cut) {
  const verb = $('verb');
  const sentence = 'The app boasts a fast checkout.';
  const fixed = applyFixes(sentence, lint(sentence, { format: 'plain' })).text;
  cut.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', () => {
    const after = b.dataset.set === 'after';
    cut.dataset.state = b.dataset.set;
    verb.textContent = (after ? fixed : sentence).split(' ')[2];
    cut.querySelectorAll('[data-set]').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
  }));
}

const panels = [...document.querySelectorAll('.panel')];
panels.forEach((p) => p.querySelector('button').addEventListener('click', () => panels.forEach((o) => {
  o.classList.toggle('open', o === p);
  o.querySelector('button').setAttribute('aria-expanded', String(o === p));
})));

// The news loop runs in CSS. It holds still while a pointer or the keyboard is on it, and for a moment after a touch.
// It also holds while off screen, so it costs nothing there. With reduced motion asked for it stays still and scrolls by hand.
const loop = document.querySelector('.loop');
if (loop) {
  let release = 0;
  const hold = (on) => loop.classList.toggle('held', on);
  loop.addEventListener('touchstart', () => { clearTimeout(release); hold(true); }, { passive: true });
  loop.addEventListener('touchend', () => { release = setTimeout(() => hold(false), 4000); }, { passive: true });
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => loop.classList.toggle('away', !e.isIntersecting)).observe(loop);
}

// The developer page: two ways in, and a copy button.
const tabs = [...document.querySelectorAll('[data-tab]')];
tabs.forEach((t) => t.addEventListener('click', () => {
  tabs.forEach((o) => o.setAttribute('aria-pressed', String(o === t)));
  document.querySelectorAll('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== t.dataset.tab; });
}));
$('copy')?.addEventListener('click', async () => {
  const code = $(tabs.find((t) => t.getAttribute('aria-pressed') === 'true').dataset.tab === 'lib' ? 'c-lib' : 'c-cli');
  const said = document.querySelector('.copied');
  try {
    await navigator.clipboard.writeText(code.textContent);
    said.textContent = 'Copied.';
  } catch {
    getSelection().selectAllChildren(code);
    said.textContent = 'Selected. Copy it with your keyboard.';
  }
});

// Entrances, and the footer mark being cut, once each comes into view.
if ('IntersectionObserver' in window) {
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  document.documentElement.classList.add('js');
  document.querySelectorAll('.reveal, .blocks').forEach((n) => seen.observe(n));
}

const burger = document.querySelector('.burger'), nav = $('nav');
const menu = (open) => { burger.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open); };
burger.addEventListener('click', () => menu(burger.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) menu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });
