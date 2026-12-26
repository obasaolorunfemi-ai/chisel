// The checker and the developer page. Each part runs only where its elements are. The checker uses the same library people install,
// and nothing typed or opened in it is sent anywhere.
import '/menu.js';
import { lint, applyFixes, findEmDashes, removeEmDashes, marketingStyle, americanReaders, punctuationCheck, createDismissals, dismissalFor, createHistory, historyTotals, historyCsv, learnFrom, parseOwn, usedBefore, refreshPack, DEFAULT_PACK } from '/lib/index.js';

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
  const fix = $('fix'), undash = $('undash'), restore = $('restore'), clear = $('clear'), house = $('house'), american = $('american'), punctuation = $('punctuation'), english = $('variety');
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
  // How many corrections were made and what became of them. Counts only, in this browser only.
  const log = createHistory({ storage });
  let batch = null;
  const settle = () => { batch?.settle(draft.value); renderLog(); };
  // What the person's own earlier writing showed: list words and rule names only, never the writing itself.
  const OWN = 'chisel:own';
  let own = null;
  try { own = parseOwn(storage?.getItem(OWN)); } catch { /* blocked */ }
  let pack = DEFAULT_PACK;
  let before = null;

  // A finding shows when the switch that covers its group is on. Missing punctuation and the two house styles are switches of their own.
  const styles = () => [punctuation.checked && punctuationCheck(), house.checked && marketingStyle(), american.checked && americanReaders()].filter(Boolean);
  const styleOf = (f) => f.ruleId.split(':')[0];
  const check = () => {
    const variety = english.value || undefined;
    const full = lint(draft.value, { pack, format: 'plain', variety, dismissed: mine.list, own });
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
      el('mark', { className: `level m-${f.severity}` }, f.ruleId.startsWith('punctuation:') ? 'Punctuation' : LABEL[f.severity]),
      el('q', {}, f.text),
      el('p', {}, plain(f.message)),
      ...beforeAi(f),
      ...dismissButton(f))));
    if (!findings.length) notes.replaceChildren(el('li', { className: 'none' }, text.trim() ? 'Nothing to explain. A clean result does not mean a person wrote it.' : 'Reasons appear here once there is writing to check.'));

    fix.disabled = applyFixes(text, report, pack).applied.length === 0;
    const dashes = findEmDashes(text, { format: 'plain' }).length;
    undash.disabled = !dashes;
    undash.textContent = !dashes ? 'No em dashes' : `Remove ${dashes.toLocaleString('en-GB')} em ${dashes === 1 ? 'dash' : 'dashes'}`;
  };

  // Evidence for the writer, looked up in the pack: whose news had this word before ChatGPT existed.
  const beforeAi = (f) => {
    const where = f.group === 'AI vocabulary' ? usedBefore(f.text, pack) : [];
    if (!where.length) return [];
    const names = where.slice(0, 3).map((v) => v.name.replace(/ English$/, ''));
    const more = where.length - names.length;
    const list = more ? `${names.join(', ')} and ${more} more ${more === 1 ? 'kind' : 'kinds'} of English` : `${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ` : ''}${names.at(-1)} English`;
    return [el('p', { className: 'before-ai' }, `People wrote it before ChatGPT. Chisel found it in news from before 2022 in ${list}.`)];
  };

  // "Normal for me": short wording is remembered as it is. For a whole sentence the kind of mark is, so no sentence is ever stored.
  const signOf = (id) => pack.rules.find((r) => r.id === id)?.sign ?? id.split(':').slice(1).join(' ').replace(/[-]/g, ' ');
  const nameOf = (d) => (d.text === undefined ? `This kind of mark (${plain(signOf(d.ruleId))})` : `“${d.text}”`);
  const dismissButton = (f) => {
    const d = dismissalFor(f);
    if (!d) return [];
    const b = el('button', { type: 'button', className: 'btn slim normal' }, d.text === undefined ? 'Stop marking this kind' : 'Normal for me', el('span', { className: 'sr' }, `: ${f.text}`));
    b.addEventListener('click', () => {
      const at = [...notes.children].indexOf(b.closest('li'));
      mine.add(f);
      log.normal(f.ruleId, { variety: english.value });
      renderLog();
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
      const b = el('button', { type: 'button', className: 'btn slim' }, 'Mark it again', el('span', { className: 'sr' }, `: ${nameOf(d)}`));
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
  // What Chisel corrected, most used first.
  const renderLog = () => {
    const rows = historyTotals(log.rows), made = rows.reduce((n, r) => n + r.made, 0), n = (x) => x.toLocaleString('en-GB');
    $('log-count').textContent = `${made ? `${n(made)} ${made === 1 ? 'correction' : 'corrections'} counted in this browser.` : 'Nothing counted yet.'}${log.on ? '' : ' Counting is off.'}`;
    $('log-list').replaceChildren(...rows.map((r) => {
      const known = r.kept + r.changed + r.undone, open = r.made - known;
      const said = r.change ? [`${n(r.made)} made`, r.kept && `${n(r.kept)} kept`, r.changed && `${n(r.changed)} changed by you`, r.undone && `${n(r.undone)} undone`, open > 0 && known > 0 && `${n(open)} not known yet`] : [`Marked as normal for you ${r.normal === 1 ? 'once' : `${n(r.normal)} times`}`];
      const name = r.change.startsWith('em dash') ? r.change : `${plain(signOf(r.rule))}${r.change ? `: ${r.change}` : ''}`;
      return el('li', {}, el('strong', {}, name.charAt(0).toUpperCase() + name.slice(1)), el('span', {}, `${said.filter(Boolean).join(', ')}.`));
    }));
    $('log-save').hidden = $('log-clear').hidden = !log.rows.length;
    $('log-turn').textContent = log.on ? 'Stop counting' : 'Start counting';
  };
  $('log-save').addEventListener('click', () => {
    settle();
    const a = el('a', { href: URL.createObjectURL(new Blob([historyCsv(log.rows)], { type: 'text/csv' })), download: 'chisel-corrections.csv' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    $('log-said').textContent = 'Saved to your device as chisel-corrections.csv.';
  });
  $('log-clear').addEventListener('click', () => {
    batch = null;
    log.clear();
    renderLog();
    $('log-said').textContent = 'Deleted.';
    $('log-turn').focus({ preventScroll: true });
  });
  $('log-turn').addEventListener('click', () => {
    log.turn(!log.on);
    if (!log.on) batch = null;
    renderLog();
    $('log-said').textContent = log.on ? 'Chisel will count its corrections from now on.' : 'Nothing more will be counted. What was counted stays until you delete it.';
  });
  // Checking against the person's own earlier writing. It is read here, the marked words in it are kept, and the writing is let go.
  const sample = $('own-text');
  const renderOwn = () => {
    $('own-forget').hidden = !own;
    $('own-count').textContent = own ? `${own.read.toLocaleString('en-GB')} words of yours read. ${own.words.length + own.rules.length} of your words and habits no longer count as strong.` : 'Chisel looks for the marked words in something you wrote before.';
    $('own-found').textContent = !own ? '' : own.words.length
      ? `You already used: ${own.words.join(', ')}. ${own.words.length === 1 ? 'It' : 'They'} will show as weak and never count as a strong sign.`
      : own.rules.length ? 'Chisel found habits of yours, and they will not count as strong signs.' : 'None of the marked words was in it. Add more of your writing if you like.';
  };
  const saveOwn = (next) => {
    own = next;
    try { if (own) storage?.setItem(OWN, JSON.stringify(own)); else storage?.removeItem(OWN); } catch { /* lasts until the page closes */ }
    render();
    renderOwn();
  };
  const learn = (text) => {
    const r = learnFrom(text, { pack, before: own ?? undefined });
    $('own-said').textContent = r.ok ? 'Done. Your writing was read here and not kept.' : r.problem;
    if (r.ok) { sample.value = ''; saveOwn(r.own); }
  };
  $('own-learn').addEventListener('click', () => learn(sample.value));
  $('own-forget').addEventListener('click', () => { saveOwn(null); $('own-said').textContent = 'Forgotten.'; $('own').querySelector('summary').focus({ preventScroll: true }); });
  $('own-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2_000_000) { $('own-said').textContent = 'That file is over 2 MB. Paste a part of it instead.'; return; }
    learn(await file.text());
  });
  const openOwn = () => { if (location.hash === '#own') { $('own').open = true; $('own').scrollIntoView(); } };
  addEventListener('hashchange', openOwn);

  // Another tab changed the list.
  addEventListener('storage', (e) => { if (e.key === 'chisel:history' || e.key === null) { log.reload(); renderLog(); }
     if (e.key === 'chisel:dismissed' || e.key === null) { mine.reload(); render(); renderMine(); }
    if (e.key === OWN || e.key === null) { try { own = parseOwn(storage.getItem(OWN)); } catch { own = null; } render(); renderOwn(); } });

  // Every change can be undone once: the text before it is kept. Corrections are counted, and those made before are looked at one last time.
  const replace = (next, corrections = []) => {
    settle();
    batch = corrections.length ? log.record(corrections, next, { variety: english.value }) : null;
    renderLog();
    before = draft.value;
    draft.value = last = next;
    restore.hidden = false;
    render();
  };

  // A new draft put over the corrected one says nothing about the corrections, so they are judged by the text just before it.
  let last = draft.value;
  const sameDraft = (a, b) => {
    const most = Math.min(a.length, b.length);
    let head = 0, tail = 0;
    while (head < most && a[head] === b[head]) head++;
    while (tail < most - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
    return head + tail >= a.length / 4;
  };
  draft.addEventListener('input', () => {
    if (batch && !sameDraft(last, draft.value)) { batch.settle(last); batch = null; renderLog(); }
    last = draft.value;
  });
  // Leaving the page is the last sight of the corrected text.
  addEventListener('pagehide', settle);
  document.addEventListener('visibilitychange', () => { if (document.hidden) settle(); });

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
    if (result.applied.length) replace(result.text, result.applied);
  });
  // Every em dash goes, also the ones marked as normal. The sentence decides what takes its place.
  undash.addEventListener('click', () => {
    const { text, removed } = removeEmDashes(draft.value, { format: 'plain' });
    if (!removed.length) return;
    replace(text, removed);
    $('copied').textContent = `${removed.length === 1 ? 'The em dash is' : `All ${removed.length.toLocaleString('en-GB')} em dashes are`} gone. Read ${removed.length === 1 ? 'that sentence' : 'those sentences'} once more before you use ${removed.length === 1 ? 'it' : 'them'}.`;
    restore.focus({ preventScroll: true });
  });
  restore.addEventListener('click', () => {
    $('copied').textContent = '';
    if (before === null) return;
    batch?.undo();
    batch = null;
    renderLog();
    draft.value = last = before;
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
    settle();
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
  renderLog();
  renderOwn();
  openOwn();

  // The rules update themselves. Ask this site for the current pack; only a verified, newer one is used. Nothing typed is sent.
  refreshPack({ url: new URL('/pack.json', location.href).href, current: DEFAULT_PACK }).then((r) => {
    if (!r.updated) return;
    pack = r.pack;
    const chosen = english.value;
    english.replaceChildren(el('option', { value: '' }, 'Any kind'), ...Object.entries(pack.varieties ?? {}).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([id, v]) => el('option', { value: id }, v.name)));
    english.value = pack.varieties?.[chosen] ? chosen : '';
    render();
    renderMine();
  });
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
