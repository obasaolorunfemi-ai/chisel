// The page runs the same library people install. Nothing typed here is sent anywhere.
import { lint, applyFixes, marketingStyle } from '/lib/index.js';

const $ = (id) => document.getElementById(id);
const draft = $('draft'), marked = $('marked'), notes = $('notes'), summary = $('summary');
const fix = $('fix'), restore = $('restore'), clear = $('clear'), house = $('house');
const RANK = { unambiguous: 3, strong: 2, weak: 1 };
const LABEL = { unambiguous: 'Unambiguous', strong: 'Strong', weak: 'Weak' };
// Page text carries no hyphens or long dashes.
const plain = (s) => s.replace(/"-ing"/g, '“ing”').replace(/\s*[—–]\s*/g, ', ');

let report;
let before = null;

const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};

const check = () => lint(draft.value, { format: 'plain', ...(house.checked ? { profile: marketingStyle() } : {}) });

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

  fix.disabled = applyFixes(text, report).applied.length === 0;
}

let timer;
draft.addEventListener('input', () => {
  before = null;
  restore.hidden = true;
  clearTimeout(timer);
  timer = setTimeout(render, 200);
});
house.addEventListener('change', render);
fix.addEventListener('click', () => {
  const result = applyFixes(draft.value, check());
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

const burger = document.querySelector('.burger'), nav = $('nav');
const menu = (open) => { burger.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open); };
burger.addEventListener('click', () => menu(burger.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) menu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });

render();
