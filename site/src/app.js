// The page runs the same library people install. Nothing typed here is sent anywhere.
import { lint, applyFixes, marketingStyle, refreshPack, DEFAULT_PACK } from '/lib/index.js';
import { groupsHtml, shownRules } from '/rules.js';

const $ = (id) => document.getElementById(id);
const draft = $('draft'), marked = $('marked'), notes = $('notes'), summary = $('summary');
const fix = $('fix'), restore = $('restore'), clear = $('clear'), house = $('house');
const switches = [...document.querySelectorAll('.switches input')];
const RANK = { unambiguous: 3, strong: 2, weak: 1 };
const LABEL = { unambiguous: 'Unambiguous', strong: 'Strong', weak: 'Weak' };
// Page text carries no hyphens or long dashes.
const plain = (s) => s.replace(/"-ing"/g, '“ing”').replace(/\s*[—–]\s*/g, ', ');

let report;
let pack = DEFAULT_PACK;
let before = null;

const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};

// A finding shows when the switch that covers its group is on.
function check() {
  const full = lint(draft.value, { pack, format: 'plain', ...(house.checked ? { profile: marketingStyle() } : {}) });
  const on = new Set(switches.filter((s) => s.checked && s.dataset.groups).flatMap((s) => s.dataset.groups.split('|')));
  // A newer pack may bring a family of signs this page has no switch for. It goes with the model habits.
  const known = new Set(switches.flatMap((s) => (s.dataset.groups ?? '').split('|')));
  const findings = full.findings.filter((f) => (f.origin === 'profile' ? house.checked : on.has(known.has(f.group) ? f.group : 'AI vocabulary')));
  const count = (level) => findings.filter((f) => f.severity === level).length;
  for (const s of switches) {
    const n = full.findings.filter((f) => (s.dataset.groups ? f.origin !== 'profile' && s.dataset.groups.split('|').includes(f.group) : f.origin === 'profile')).length;
    const found = s.closest('li').querySelector('.found');
    if (found) found.textContent = !s.checked ? 'Switched off.' : `${n} in your draft now.`;
  }
  return { ...full, findings, counts: { unambiguous: count('unambiguous'), strong: count('strong'), weak: count('weak') } };
}

// Overlapping findings share one mark, which takes the strongest of them.
function spans(findings) {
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
}

function select(ids) {
  document.querySelectorAll('.on').forEach((n) => n.classList.remove('on'));
  ids.forEach((i) => notes.children[i]?.classList.add('on'));
  marked.querySelectorAll('mark').forEach((m) => {
    if (m.dataset.ids.split(',').some((i) => ids.includes(Number(i)))) m.classList.add('on');
  });
}

function render() {
  const text = draft.value;
  report = check();
  const findings = report.findings;

  const parts = [];
  let at = 0;
  for (const s of spans(findings)) {
    parts.push(text.slice(at, s.start));
    const m = el('mark', { className: `m-${s.severity}`, tabIndex: 0, title: `${LABEL[s.severity]} sign` }, text.slice(s.start, s.end));
    m.dataset.ids = s.ids.join(',');
    const go = () => { select(s.ids); notes.children[s.ids[0]]?.scrollIntoView({ block: 'nearest' }); };
    m.addEventListener('click', go);
    m.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    parts.push(m);
    at = s.end;
  }
  parts.push(text.slice(at));
  marked.replaceChildren(...parts);

  const c = report.counts;
  summary.textContent = !text.trim()
    ? 'Paste a draft to check it.'
    : !findings.length
      ? 'No signs found. That does not tell you who wrote it.'
      : `${findings.length} ${findings.length === 1 ? 'sign' : 'signs'}: ${c.unambiguous} unambiguous, ${c.strong} strong, ${c.weak} weak.`;

  notes.replaceChildren(...findings.map((f) => {
    const li = el('li', {},
      el('mark', { className: `level m-${f.severity}` }, LABEL[f.severity]),
      el('q', {}, f.text),
      el('p', {}, plain(f.message)));
    return li;
  }));

  fix.disabled = applyFixes(text, report, pack).applied.length === 0;
}

let timer;
draft.addEventListener('input', () => {
  before = null;
  restore.hidden = true;
  clearTimeout(timer);
  timer = setTimeout(render, 200);
});
switches.forEach((s) => s.addEventListener('change', render));
fix.addEventListener('click', () => {
  const result = applyFixes(draft.value, check(), pack);
  if (!result.applied.length) return;
  before = draft.value;
  draft.value = result.text;
  restore.hidden = false;
  render();
});
restore.addEventListener('click', () => {
  if (before === null) return;
  draft.value = before;
  before = null;
  restore.hidden = true;
  render();
});
clear.addEventListener('click', () => {
  before = draft.value;
  draft.value = '';
  restore.hidden = false;
  render();
  draft.focus();
});

// Check my own draft: empty the box and put the cursor in it. Restore brings the sample back.
$('own').addEventListener('click', () => {
  clear.click();
  $('try').scrollIntoView({ block: 'start' });
  draft.focus({ preventScroll: true });
});

// The big before and after: the real fix from the library, not a written example.
const cut = document.querySelector('.cut'), verb = $('verb');
const sentence = 'The app boasts a fast checkout.';
const fixed = applyFixes(sentence, lint(sentence, { format: 'plain' })).text;
cut.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', () => {
  const after = b.dataset.set === 'after';
  cut.dataset.state = b.dataset.set;
  verb.textContent = (after ? fixed : sentence).split(' ')[2];
  cut.querySelectorAll('[data-set]').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
}));

const panels = [...document.querySelectorAll('.panel')];
panels.forEach((p) => p.querySelector('button').addEventListener('click', () => panels.forEach((o) => {
  o.classList.toggle('open', o === p);
  o.querySelector('button').setAttribute('aria-expanded', String(o === p));
})));

const tabs = [...document.querySelectorAll('[data-tab]')];
tabs.forEach((t) => t.addEventListener('click', () => {
  tabs.forEach((o) => o.setAttribute('aria-pressed', String(o === t)));
  document.querySelectorAll('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== t.dataset.tab; });
}));
$('copy').addEventListener('click', async () => {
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

if ('IntersectionObserver' in window) {
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  document.documentElement.classList.add('js');
  document.querySelectorAll('.reveal').forEach((n) => seen.observe(n));
}

const burger = document.querySelector('.burger'), nav = $('nav');
const menu = (open) => { burger.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open); };
burger.addEventListener('click', () => menu(burger.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) menu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });

render();

// The rules update themselves. Ask this site for the current pack; only a verified, newer one is used. Nothing typed is sent.
refreshPack({ url: new URL('/pack.json', location.href).href, current: DEFAULT_PACK }).then((r) => {
  if (!r.updated) return;
  pack = r.pack;
  document.querySelector('.rules').innerHTML = groupsHtml(pack);
  document.querySelector('.all summary').textContent = `See all ${shownRules(pack).length} rules in pack ${pack.version}`;
  render();
});
