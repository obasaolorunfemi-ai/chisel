// A second human baseline: news writing from before 2022 in several kinds of English, read from the Internet Archive's copies.
// The Wikipedia baseline is one kind of English, mostly American and British reference prose. A rule that is fair to it can still
// accuse a Nigerian, Ghanaian, Kenyan or Indian writer whose formal English uses some of the same words models later overused.
// British and American news are measured the same way, so a difference between kinds of English is not mistaken for news style.
//   node scripts/regional-baseline.mjs           fetch the pinned articles into .baseline/regional/<variety>/ (skips those already there)
//   node scripts/regional-baseline.mjs --pin     choose and pin a new list from the Archive's index (captures from 2018 to 2021)
// Only the addresses are committed (baseline/regional.json). The articles belong to their publishers and are never committed.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = new URL('..', import.meta.url);
export const REGIONAL_DIR = fileURLToPath(new URL('.baseline/regional/', ROOT));
const LIST = new URL('baseline/regional.json', ROOT);
const UA = { 'user-agent': 'chisel-rule-check/0.3 (false alarm measurement; https://github.com/obasaolorunfemi-ai/chisel)' };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const PER_SOURCE = 25;

/** Where each kind of English is read from. `prefix` is asked of the Archive's index; `article` keeps only addresses of single articles. */
export const SOURCES = [
  { variety: 'nigerian', name: 'TheCable', prefix: 'thecable.ng/', article: /^https?:\/\/(?:www\.)?thecable\.ng\/[a-z0-9]+(?:-[a-z0-9]+){4,}\/?$/ },
  { variety: 'nigerian', name: 'The Guardian Nigeria', prefix: 'guardian.ng/news/', article: /^https?:\/\/(?:www\.)?guardian\.ng\/news\/[a-z0-9]+(?:-[a-z0-9]+){4,}\/?$/ },
  { variety: 'nigerian', name: 'Premium Times', prefix: 'premiumtimesng.com/news/', article: /^https?:\/\/(?:www\.)?premiumtimesng\.com\/news\/[a-z0-9/-]*\d{5,}-[a-z0-9-]{20,}\.html$/ },
  { variety: 'nigerian', name: 'Nairametrics', prefix: 'nairametrics.com/2019/', article: /^https?:\/\/(?:www\.)?nairametrics\.com\/20(?:1[89]|2[01])\/\d\d\/\d\d\/[a-z0-9]+(?:-[a-z0-9]+){4,}\/?$/ },
  { variety: 'ghanaian', name: 'Graphic Online', prefix: 'graphic.com.gh/news/', article: /^https?:\/\/(?:www\.)?graphic\.com\.gh\/news\/[a-z-]+\/[a-z0-9]+(?:-[a-z0-9]+){4,}\.html$/ },
  { variety: 'ghanaian', name: 'Citi Newsroom', prefix: 'citinewsroom.com/2019/', article: /^https?:\/\/(?:www\.)?citinewsroom\.com\/20(?:1[89]|2[01])\/\d\d\/[a-z0-9]+(?:-[a-z0-9]+){4,}\/?$/ },
  { variety: 'ghanaian', name: 'MyJoyOnline', prefix: 'myjoyonline.com/', article: /^https?:\/\/(?:www\.)?myjoyonline\.com\/[a-z0-9]+(?:-[a-z0-9]+){5,}\/?$/ },
  { variety: 'kenyan', name: 'The Star (Kenya)', prefix: 'the-star.co.ke/news/2020-', article: /^https?:\/\/(?:www\.)?the-star\.co\.ke\/news\/20(?:1[89]|2[01])-\d\d-\d\d-[a-z0-9-]{20,}\/?$/ },
  { variety: 'kenyan', name: 'Nation (Kenya)', prefix: 'nation.africa/kenya/news/', article: /^https?:\/\/(?:www\.)?nation\.africa\/kenya\/news\/[a-z0-9/-]*[a-z0-9]+(?:-[a-z0-9]+){4,}-\d{5,}\/?$/ },
  { variety: 'kenyan', name: 'Kenyans.co.ke', prefix: 'kenyans.co.ke/news/', article: /^https?:\/\/(?:www\.)?kenyans\.co\.ke\/news\/\d{4,}-[a-z0-9-]{20,}\/?$/ },
  { variety: 'indian', name: 'The Hindu', prefix: 'thehindu.com/news/', article: /^https?:\/\/(?:www\.)?thehindu\.com\/news\/[a-z0-9/-]+\/article\d{6,}\.ece$/ },
  { variety: 'indian', name: 'The Indian Express', prefix: 'indianexpress.com/article/', article: /^https?:\/\/(?:www\.)?indianexpress\.com\/article\/[a-z0-9/-]+-\d{6,}\/?$/ },
  { variety: 'indian', name: 'Mint', prefix: 'livemint.com/news/', article: /^https?:\/\/(?:www\.)?livemint\.com\/news\/[a-z0-9/-]+-\d{10,}\.html$/ },
  { variety: 'british', name: 'The Guardian (UK)', prefix: 'theguardian.com/uk-news/2019/', article: /^https?:\/\/(?:www\.)?theguardian\.com\/uk-news\/20(?:1[89]|2[01])\/[a-z]{3}\/\d\d\/[a-z0-9-]{20,}$/ },
  { variety: 'british', name: 'BBC News', prefix: 'bbc.co.uk/news/uk-', article: /^https?:\/\/(?:www\.)?bbc\.co\.uk\/news\/uk-(?:[a-z-]+-)?\d{8}$/ },
  { variety: 'british', name: 'The Independent', prefix: 'independent.co.uk/news/uk/', article: /^https?:\/\/(?:www\.)?independent\.co\.uk\/news\/uk\/[a-z0-9/-]+-[a-z0-9]{6,}\.html$/ },
  { variety: 'american', name: 'NPR', prefix: 'npr.org/2019/', article: /^https?:\/\/(?:www\.)?npr\.org\/20(?:1[89]|2[01])\/\d\d\/\d\d\/\d{6,}\/[a-z0-9-]{20,}$/ },
  { variety: 'american', name: 'AP News', prefix: 'apnews.com/article/', article: /^https?:\/\/(?:www\.)?apnews\.com\/article\/[a-z0-9-]{20,}-[0-9a-f]{32}$/ },
  { variety: 'american', name: 'CNN', prefix: 'cnn.com/2019/', article: /^https?:\/\/(?:www\.|edition\.)?cnn\.com\/20(?:1[89]|2[01])\/\d\d\/\d\d\/[a-z]+\/[a-z0-9-]{15,}\/index\.html$/ },
  { variety: 'southafrican', name: 'IOL', prefix: 'iol.co.za/news/south-africa/', article: /^https?:\/\/(?:www\.)?iol\.co\.za\/news\/south-africa\/[a-z0-9/-]+-[a-z0-9-]*\d{6,}\/?$/ },
  { variety: 'southafrican', name: 'Daily Maverick', prefix: 'dailymaverick.co.za/article/2019-', article: /^https?:\/\/(?:www\.)?dailymaverick\.co\.za\/article\/20(?:1[89]|2[01])-\d\d-\d\d-[a-z0-9-]{20,}\/?$/ },
  { variety: 'zimbabwean', name: 'The Herald (Zimbabwe)', prefix: 'herald.co.zw/', article: /^https?:\/\/(?:www\.)?herald\.co\.zw\/[a-z0-9]+(?:-[a-z0-9]+){3,}\/?$/ },
  { variety: 'zimbabwean', name: 'NewsDay Zimbabwe', prefix: 'newsday.co.zw/2019/', article: /^https?:\/\/(?:www\.)?newsday\.co\.zw\/20(?:1[89]|2[01])\/\d\d\/[a-z0-9]+(?:-[a-z0-9]+){3,}\/?$/ },
  { variety: 'zambian', name: 'Lusaka Times', prefix: 'lusakatimes.com/2019/', article: /^https?:\/\/(?:www\.)?lusakatimes\.com\/20(?:1[89]|2[01])\/\d\d\/\d\d\/[a-z0-9]+(?:-[a-z0-9]+){3,}\/?$/ },
  { variety: 'ugandan', name: 'The Independent (Uganda)', prefix: 'independent.co.ug/', article: /^https?:\/\/(?:www\.)?independent\.co\.ug\/[a-z0-9]+(?:-[a-z0-9]+){4,}\/?$/ },
  { variety: 'ugandan', name: 'Daily Monitor', prefix: 'monitor.co.ug/uganda/news/national/', article: /^https?:\/\/(?:www\.)?monitor\.co\.ug\/uganda\/news\/national\/[a-z0-9]+(?:-[a-z0-9]+){3,}-\d{5,}\/?$/ },
  { variety: 'tanzanian', name: 'The Citizen (Tanzania)', prefix: 'thecitizen.co.tz/news/', article: /^https?:\/\/(?:www\.)?thecitizen\.co\.tz\/news\/[A-Za-z0-9/-]*[A-Za-z0-9]+(?:-[A-Za-z0-9]+){3,}[a-z0-9/-]*(?:\/index\.html)?$/ },
  { variety: 'sierraleonean', name: 'Sierra Leone Telegraph', prefix: 'thesierraleonetelegraph.com/', article: /^https?:\/\/(?:www\.)?thesierraleonetelegraph\.com\/[a-z0-9]+(?:-[a-z0-9]+){4,}\/?$/ },
  { variety: 'pakistani', name: 'Dawn', prefix: 'dawn.com/news/14', article: /^https?:\/\/(?:www\.)?dawn\.com\/news\/\d{7}(?:\/[a-z0-9-]{15,})\/?$/ },
  { variety: 'pakistani', name: 'The Express Tribune', prefix: 'tribune.com.pk/story/2', article: /^https?:\/\/(?:www\.)?tribune\.com\.pk\/story\/\d{6,}\/[a-z0-9-]{20,}\/?$/ },
  { variety: 'bangladeshi', name: 'The Daily Star (Bangladesh)', prefix: 'thedailystar.net/city/news/', article: /^https?:\/\/(?:www\.)?thedailystar\.net\/city\/news\/[a-z0-9]+(?:-[a-z0-9]+){3,}\/?$/ },
  { variety: 'bangladeshi', name: 'Dhaka Tribune', prefix: 'dhakatribune.com/bangladesh/2019/', article: /^https?:\/\/(?:www\.)?dhakatribune\.com\/bangladesh\/[a-z0-9/-]*20(?:1[89]|2[01])\/\d\d\/\d\d\/[a-z0-9-]{20,}\/?$/ },
  { variety: 'srilankan', name: 'Daily Mirror (Sri Lanka)', prefix: 'dailymirror.lk/breaking_news/', article: /^https?:\/\/(?:www\.)?dailymirror\.lk\/breaking_news\/[A-Za-z0-9-]{15,}\/\d+-\d+\/?$/ },
  { variety: 'srilankan', name: 'Colombo Gazette', prefix: 'colombogazette.com/2019/', article: /^https?:\/\/(?:www\.)?colombogazette\.com\/20(?:1[89]|2[01])\/\d\d\/\d\d\/[a-z0-9]+(?:-[a-z0-9]+){3,}\/?$/ },
  { variety: 'singaporean', name: 'CNA', prefix: 'channelnewsasia.com/news/singapore/', article: /^https?:\/\/(?:www\.)?channelnewsasia\.com\/news\/singapore\/[a-z0-9-]{20,}-\d{7,}\/?$/ },
  { variety: 'singaporean', name: 'The Straits Times', prefix: 'straitstimes.com/singapore/', article: /^https?:\/\/(?:www\.)?straitstimes\.com\/singapore\/(?:[a-z-]+\/)?[a-z0-9]+(?:-[a-z0-9]+){5,}\/?$/ },
  { variety: 'malaysian', name: 'Malay Mail', prefix: 'malaymail.com/news/malaysia/2019/', article: /^https?:\/\/(?:www\.)?malaymail\.com\/news\/malaysia\/20(?:1[89]|2[01])\/\d\d\/\d\d\/[a-z0-9-]{20,}\/\d+\/?$/ },
  { variety: 'malaysian', name: 'Free Malaysia Today', prefix: 'freemalaysiatoday.com/category/nation/2019/', article: /^https?:\/\/(?:www\.)?freemalaysiatoday\.com\/category\/nation\/20(?:1[89]|2[01])\/\d\d\/\d\d\/[a-z0-9-]{20,}\/?$/ },
  { variety: 'hongkong', name: 'Hong Kong Free Press', prefix: 'hongkongfp.com/2019/', article: /^https?:\/\/(?:www\.)?hongkongfp\.com\/20(?:1[89]|2[01])\/\d\d\/\d\d\/[a-z0-9-]{20,}\/?$/ },
  { variety: 'caribbean', name: 'Jamaica Observer', prefix: 'jamaicaobserver.com/news/', article: /^https?:\/\/(?:www\.)?jamaicaobserver\.com\/news\/[a-z0-9-]{15,}_\d{5,}\/?$/ },
  { variety: 'caribbean', name: 'Trinidad and Tobago Newsday', prefix: 'newsday.co.tt/2019/', article: /^https?:\/\/(?:www\.)?newsday\.co\.tt\/20(?:1[89]|2[01])\/\d\d\/\d\d\/[a-z0-9]+(?:-[a-z0-9]+){2,}\/?$/ },
  { variety: 'caribbean', name: 'Barbados Today', prefix: 'barbadostoday.bb/2019/', article: /^https?:\/\/(?:www\.)?barbadostoday\.bb\/20(?:1[89]|2[01])\/\d\d\/\d\d\/[a-z0-9]+(?:-[a-z0-9]+){2,}\/?$/ },
  { variety: 'caribbean', name: 'Stabroek News', prefix: 'stabroeknews.com/2019/', article: /^https?:\/\/(?:www\.)?stabroeknews\.com\/20(?:1[89]|2[01])\/\d\d\/\d\d\/[a-z0-9/-]*[a-z0-9]+(?:-[a-z0-9]+){3,}\/?$/ },
  { variety: 'australian', name: 'ABC News (Australia)', prefix: 'abc.net.au/news/2019-', article: /^https?:\/\/(?:www\.)?abc\.net\.au\/news\/20(?:1[89]|2[01])-\d\d-\d\d\/[a-z0-9-]{15,}\/\d{7,}\/?$/ },
  { variety: 'newzealand', name: 'RNZ', prefix: 'rnz.co.nz/news/national/', article: /^https?:\/\/(?:www\.)?rnz\.co\.nz\/news\/national\/\d{6}\/[a-z0-9-]{15,}\/?$/ },
  { variety: 'canadian', name: 'CBC News', prefix: 'cbc.ca/news/canada/', article: /^https?:\/\/(?:www\.)?cbc\.ca\/news\/canada\/[a-z0-9/-]+-1\.\d{7}\/?$/ },
];

export const VARIETY_NAMES = { nigerian: 'Nigerian English', ghanaian: 'Ghanaian English', kenyan: 'Kenyan English', indian: 'Indian English', british: 'British English', american: 'American English',
  southafrican: 'South African English', zimbabwean: 'Zimbabwean English', zambian: 'Zambian English', ugandan: 'Ugandan English', tanzanian: 'Tanzanian English', sierraleonean: 'Sierra Leonean English', pakistani: 'Pakistani English', bangladeshi: 'Bangladeshi English', srilankan: 'Sri Lankan English', singaporean: 'Singaporean English', malaysian: 'Malaysian English', hongkong: 'Hong Kong English', caribbean: 'Caribbean English', australian: 'Australian English', newzealand: 'New Zealand English', canadian: 'Canadian English' };

async function get(url, tries = 6, waitMs = 90000) {
  let problem;
  for (let i = 0; i <= tries; i++) {
    try {
      const res = await fetch(url, { headers: UA, redirect: 'follow', signal: AbortSignal.timeout(waitMs) });
      if (res.ok) return await res.text();
      problem = `${res.status}`;
      if (res.status === 404 || res.status === 403) break;
    } catch (e) { problem = e.message; }
    // The Archive answers 429 when asked too often, and keeps refusing for a while. Back off for minutes, not seconds.
    await pause(problem === '429' ? 60000 * (i + 1) : 4000 * (i + 1));
  }
  throw new Error(`${url} failed: ${problem}`);
}

/** Addresses of archived articles for one source: captured from 2018 to 2021, so written before ChatGPT. */
async function index(source) {
  const q = new URLSearchParams({ url: source.prefix, matchType: 'prefix', from: '2018', to: '2021', fl: 'timestamp,original', collapse: 'urlkey', limit: '3000' });
  const body = `${q}&filter=statuscode:200&filter=mimetype:text/html`;
  // The index answers in about 100 seconds for 3,000 addresses. It returns them in address order, so a source's articles lean
  // towards titles early in the alphabet: a known skew, the same for every kind of English.
  const text = await get(`https://web.archive.org/cdx/search/cdx?${body}`, 2, 240000);
  const seen = new Set();
  const out = [];
  for (const line of text.split('\n')) {
    const [timestamp, raw] = line.trim().split(' ');
    if (!/^20(?:1[89]|2[01])\d{10}$/.test(timestamp ?? '')) continue;
    const url = raw.replace(/^http:/, 'https:').replace(/[?#].*$/, '').replace(/\/(?:amp|feed)\/?$/, '/');
    const key = url.replace(/^https:\/\/(?:www\.|edition\.)?/, '').replace(/\/$/, '');
    if (!source.article.test(url) || seen.has(key)) continue;
    seen.add(key);
    out.push({ timestamp, url });
  }
  return out;
}

async function pin() {
  // A second run keeps what is pinned and only asks again for sources that have nothing yet (the Archive often answers 503).
  const pages = existsSync(LIST) ? JSON.parse(readFileSync(LIST, 'utf8')).pages : [];
  for (const source of SOURCES) {
    if (pages.some((p) => p.source === source.name)) continue;
    let found = [];
    try { found = await index(source); } catch (e) { console.log(`${source.name}: index failed (${e.message})`); }
    // Spread through the list, so one month or one section does not dominate.
    const step = Math.max(1, Math.floor(found.length / (PER_SOURCE * 2)));
    const chosen = found.filter((_, i) => i % step === 0).slice(0, PER_SOURCE * 2);
    console.log(`${source.name}: ${found.length} articles in the index, ${chosen.length} pinned`);
    for (const c of chosen) pages.push({ variety: source.variety, source: source.name, ...c });
    save(pages);
    await pause(3000);
  }
  console.log(`pinned ${pages.length}`);
}

// Twice as many are pinned as are needed, because some archived copies turn out to be indexes, galleries or too short. Saved after each source.
function save(pages) {
  writeFileSync(LIST, JSON.stringify({ note: `News articles from before 2022, by kind of English, read from Internet Archive copies to measure false alarms. Only the addresses are stored here. Up to ${PER_SOURCE} usable articles per source are measured.`, perSource: PER_SOURCE, pages }, null, 1) + '\n');
}

const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '\u2014', ndash: '\u2013', rsquo: '\u2019', lsquo: '\u2018', rdquo: '\u201d', ldquo: '\u201c', hellip: '\u2026' };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTITY[e.toLowerCase()] ?? m);
const BOILER = /(?:subscribe|newsletter|cookie|all rights reserved|©|click here|read also|read more|also read|follow us|download (?:our|the) app|sign up|advertisement|whatsapp|telegram|join our|copyright|terms of use|privacy policy|related stories|share this)/i;

/** The paragraphs of an article page: text inside <p>, without page furniture. */
export function paragraphsOf(html) {
  const body = html.replace(/<(script|style|noscript|nav|footer|header|aside|form|figure|svg|iframe)\b[\s\S]*?<\/\1>/gi, ' ');
  const out = [];
  for (const [, inner] of body.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)) {
    const t = decode(inner.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
    if (t.split(' ').length >= 12 && !BOILER.test(t)) out.push(t);
  }
  return out;
}

const idOf = (url) => createHash('sha256').update(url).digest('hex').slice(0, 16);

/** `only` limits the fetch to these source names. */
export async function fetchRegional(only) {
  const { pages, perSource = PER_SOURCE } = JSON.parse(readFileSync(LIST, 'utf8'));
  const bySource = new Map();
  for (const p of pages) { if (!bySource.has(p.source)) bySource.set(p.source, []); bySource.get(p.source).push(p); }
  for (const [name, list] of bySource) {
    if (only && !only.includes(name)) continue;
    const dir = `${REGIONAL_DIR}${list[0].variety}/`;
    mkdirSync(dir, { recursive: true });
    const raw = [];
    for (const p of list) {
      const file = `${dir}${idOf(p.url)}.txt`;
      if (existsSync(file)) { raw.push({ p, file, paras: null }); continue; }
      if (raw.filter((x) => x.paras === null || x.paras.length).length >= perSource + 5) break;
      try {
        const html = await get(`https://web.archive.org/web/${p.timestamp}id_/${p.url}`, 3);
        raw.push({ p, file, paras: paragraphsOf(html) });
      } catch (e) { console.log(`  skipped ${p.url}: ${e.message}`); }
      await pause(5000); // about 12 requests a minute, under the Archive's limit
    }
    // A paragraph seen on several pages of one site is the site talking (a slogan, a disclaimer), not an article.
    const count = new Map();
    for (const r of raw) for (const t of new Set(r.paras ?? [])) count.set(t, (count.get(t) ?? 0) + 1);
    let kept = raw.filter((r) => r.paras === null).length;
    for (const r of raw) {
      if (r.paras === null || kept >= perSource) continue;
      const text = r.paras.filter((t) => (count.get(t) ?? 0) < 3).join('\n\n');
      if (text.split(/\s+/).length < 250) continue;
      writeFileSync(r.file, `${text}\n`);
      kept++;
    }
    console.log(`${name}: ${Math.min(kept, perSource)} articles ready`);
  }
  return REGIONAL_DIR;
}

/** Whether a pinned article was fetched and kept. */
export const onDisk = (p) => existsSync(`${REGIONAL_DIR}${p.variety}/${idOf(p.url)}.txt`);

/** The varieties that have text on disk, with their folders. */
export function regionalFolders() {
  if (!existsSync(REGIONAL_DIR)) return [];
  return readdirSync(REGIONAL_DIR).filter((v) => VARIETY_NAMES[v]).map((v) => ({ variety: v, name: VARIETY_NAMES[v], dir: `${REGIONAL_DIR}${v}/` }));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await (process.argv.includes('--pin') ? pin() : fetchRegional());
