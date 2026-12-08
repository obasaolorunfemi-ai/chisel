// A baseline of writing by people, for the false positive gate: English Wikipedia articles as they read before 2022, before ChatGPT.
// The exact revisions are pinned in baseline/wikipedia.json, so the test is the same wherever it runs. The text itself is not committed.
//   node scripts/human-baseline.mjs            fetch the pinned revisions into .baseline/ (skips those already there)
//   node scripts/human-baseline.mjs --pin      choose and pin a new list (a sample of featured articles)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = new URL('..', import.meta.url);
export const BASELINE_DIR = fileURLToPath(new URL('.baseline/', ROOT));
const LIST = new URL('baseline/wikipedia.json', ROOT);
const API = 'https://en.wikipedia.org/w/api.php';
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

export async function api(params, tries = 8) {
  const url = `${API}?${new URLSearchParams({ format: 'json', formatversion: '2', ...params })}`;
  for (let i = 0; ; i++) {
    let res, body = null, problem;
    try {
      res = await fetch(url, { headers: { 'user-agent': 'chisel-rule-check/0.2' }, signal: AbortSignal.timeout(60000) });
      body = res.ok ? await res.json() : null;
      if (body && !body.error) return body;
      problem = `Wikipedia answered ${res.status} ${body?.error?.code ?? ''}`;
    } catch (e) { problem = `Wikipedia could not be reached: ${e.message}`; }
    if (i >= tries) throw new Error(problem);
    await pause(Math.max(Number(res?.headers.get('retry-after')) * 1000 || 0, 5000 * (i + 1)));
  }
}

/** The running text of an article's wikitext: no templates, tables, references, files or markup. */
export function proseOf(wikitext) {
  let s = wikitext.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref\b[^>]*\/>/gi, '').replace(/<ref\b[\s\S]*?<\/ref>/gi, '').replace(/<(math|gallery|timeline|score|syntaxhighlight)\b[\s\S]*?<\/\1>/gi, '');
  s = s.split(/\n==+\s*(?:References|Notes|Footnotes|Citations|See also|Bibliography|Sources|Further reading|External links)\b/)[0];
  const strip = (re) => { for (let before = ''; before !== s;) { before = s; s = s.replace(re, ''); } };
  strip(/\{\{[^{}]*\}\}/g);
  strip(/\{\|(?:(?!\{\|)[\s\S])*?\|\}/g);
  strip(/\[\[(?:File|Image|Category):(?:[^\[\]]|\[\[[^\[\]]*\]\]|\[[^\[\]]*\])*\]\]/gi);
  const entity = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', mdash: '\u2014', ndash: '\u2013' };
  return s.replace(/\[\[(?:[^\[\]|]*\|)?([^\[\]]*)\]\]/g, '$1').replace(/\[https?:\/\/\S+ ([^\]]*)\]/g, '$1').replace(/\[https?:\/\/\S+\]/g, '')
    .replace(/'{2,}/g, '').replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot|nbsp|mdash|ndash);/g, (_, n) => entity[n])
    .split('\n').filter((l) => !/^[=|!{}:;]/.test(l)).map((l) => l.replace(/^[*#]+\s*/, '').trim()).filter((l) => l.length > 40).join('\n\n');
}

async function members(category) {
  const out = [];
  let more = {};
  do {
    const j = await api({ action: 'query', list: 'categorymembers', cmtitle: category, cmnamespace: '0', cmlimit: '500', ...more });
    out.push(...j.query.categorymembers.map((m) => m.title));
    more = j.continue ?? null;
    await pause(1000);
  } while (more);
  return out;
}

async function pin() {
  const every = (xs, n) => xs.filter((_, i) => i % Math.max(1, Math.floor(xs.length / n)) === 0).slice(0, n);
  const titles = every(await members('Category:Featured articles'), 220);
  console.log(`${titles.length} articles chosen`);
  mkdirSync(new URL('baseline/', ROOT), { recursive: true });
  const list = existsSync(LIST) ? JSON.parse(readFileSync(LIST, 'utf8')).pages : [];
  // Saved after each one, so a run that stops can be started again.
  const save = () => writeFileSync(LIST, JSON.stringify({ note: 'English Wikipedia revisions from before 2022, used only to measure false alarms. CC BY-SA 4.0.', pages: list }, null, 1) + '\n');
  for (const title of titles.filter((t) => !list.some((p) => p.title === t))) {
    const j = await api({ action: 'query', prop: 'revisions', titles: title, rvprop: 'ids|timestamp', rvstart: '2021-12-31T23:59:59Z', rvdir: 'older', rvlimit: '1' });
    const r = j.query.pages[0].revisions?.[0];
    if (r) { list.push({ title, revid: r.revid, date: r.timestamp.slice(0, 10) }); save(); if (list.length % 25 === 0) console.log(`${list.length} pinned`); }
    await pause(700);
  }
  console.log(`pinned ${list.length} revisions`);
}

export async function fetchBaseline() {
  const { pages } = JSON.parse(readFileSync(LIST, 'utf8'));
  mkdirSync(BASELINE_DIR, { recursive: true });
  const todo = pages.map((p) => p.revid).filter((id) => !existsSync(`${BASELINE_DIR}${id}.txt`));
  while (todo.length) {
    // 40 at a time. A reply too large for the server leaves some out, so those go back on the list.
    const want = todo.splice(0, 40);
    const j = await api({ action: 'query', prop: 'revisions', revids: want.join('|'), rvprop: 'ids|content', rvslots: 'main' });
    let got = 0;
    for (const page of j.query.pages ?? []) for (const r of page.revisions ?? []) if (r.slots?.main?.content !== undefined) { writeFileSync(`${BASELINE_DIR}${r.revid}.txt`, proseOf(r.slots.main.content) + '\n'); got++; }
    // Nothing back at all means these are gone from Wikipedia. Do not ask for them again.
    if (got) todo.push(...want.filter((id) => !existsSync(`${BASELINE_DIR}${id}.txt`)));
    await pause(1000);
  }
  const have = pages.filter((p) => existsSync(`${BASELINE_DIR}${p.revid}.txt`)).length;
  console.log(`baseline: ${have} of ${pages.length} pinned revisions ready`);
  if (have < pages.length * 0.9) throw new Error('Too much of the baseline is missing to trust a measurement.');
  return BASELINE_DIR;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await (process.argv.includes('--pin') ? pin() : fetchBaseline());
