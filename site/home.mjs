// The parts of the home page that come from data: the rules in the pack, the news, the words, and what was measured.
import { readFileSync } from 'node:fs';
import { esc, plain, shownRules, STATUS } from './src/rules.js';
import { NEWS } from './src/news.js';
import { INSIGHTS, byline } from './src/insights.js';
import { read, wordGroups, yearLinks } from './src/words.js';

const measured = JSON.parse(readFileSync(new URL('../baseline/measured.json', import.meta.url), 'utf8'));
const n = (x) => x.toLocaleString('en-GB');
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const short = (name) => name.replace(/ English$/, '');
const small = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const spell = (x) => small[x] ?? String(x);
const out = (href) => (/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : '');
const ARROW = '<svg class="arrow" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 10 10 2M4 2h6v6"/></svg>';
const CHEV = '<svg class="chev" width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="m1 1.5 5 5 5-5"/></svg>';

export const wordList = JSON.parse(readFileSync(new URL('../packs/words.json', import.meta.url), 'utf8'));
const WORDS = read(wordList.words);

// What publishers reported, each from the page it links to.
const SOLD = [
  ['$75m+', 'Taylor & Francis', 'What its owner, Informa, expected from AI deals in 2024. Its report says the content helps train language models.', 'https://www.informa.com/globalassets/documents/investor-relations/2024/informa-2024-half-year-results.pdf', 'Informa, July 2024'],
  ['$49m', 'Wiley', 'What it made from AI in the year to April 2026. That takes its total past $110 million.', 'https://datalicensingnews.com/news/wiley-49-million-fiscal-2026-ai-revenue/', 'Data Licensing News, November 2026'],
  ['Under $100', 'Johns Hopkins', 'What its press told authors to expect for each book. It had already licensed some journal content to an AI company.', 'https://www.thebanner.com/education/higher-education/johns-hopkins-press-artificial-intelligence-ai-llm-QKOMZUWMNBC4NLF63TNLPQHD2Q/', 'The Baltimore Banner, July 2025'],
];

/** One card for an essay or the paper: title, summary, then who and when in small type. */
export const readCard = (x, href, cta, cls, big) => `<a class="read ${cls}" href="${href}"${out(href)}>${big ? `<strong class="big">${esc(x.title)}</strong>` : `<strong>${esc(x.title)}</strong>`}<span>${esc(x.summary)}</span><span class="date">${esc(x.cardDate)}</span><span class="who">${esc(byline(x))}${x.research ? '<br>Published at Extrafemi Research' : ''}</span><b>${cta}</b></a>`;
const CTA = { Article: 'See the screenshots', Essay: 'Read the essay', 'Test results': 'Read the results', 'Technical paper': 'Read the paper' };
export const readCards = () => INSIGHTS.map((x, i) => readCard(x, `/insights/${x.slug}/`, CTA[x.kicker], ['peach', 'mint', 'pink', 'blue'][i % 4], i === 0)).join('\n');

export function homeParts(pack, bands) {
  const rules = shownRules(pack);
  const articles = measured.news.reduce((s, v) => s + v.articles, 0);
  const kinds = measured.news.length;
  const { passages, words, flagged } = measured.wikipedia;
  const KINDS_ID = `tested-on-${spell(kinds)}-kinds-of-english`;
  const MENUS = [
    ['How it works', [['Before and after', '#how', 'A marked draft, then the rewrite'], ['Customer replies', '#replies', 'Catch it before you press send'], ['What it catches', '#catches', `All ${rules.length} rules in ${spell(bands.length)} families`], ['Limits', '#limits', 'What Chisel cannot tell you']]],
    ['Why Chisel', [['Scores are accusing people', '#news', `${cap(spell(NEWS.length))} stories, with links`], ['Research sold to AI firms', '#sold', 'What publishers reported'], ['How old the words are', '/words/', 'First known use of each one'], ['Test results', '#proof', `${n(words)} words of Wikipedia checked`], ['Kinds of English', `/insights/test-results/#${KINDS_ID}`, `The ${spell(kinds)} it has been tested on`]]],
    ['Insights', [...INSIGHTS.map((i) => [i.title, `/insights/${i.slug}/`, i.menu]), ['All insights', '/insights/', 'Essays on writing and detectors']]],
  ];
  for (const [, items] of MENUS) for (const item of items) if (item[1].startsWith('#')) item[1] = `/${item[1]}`;
  const link = ([name, href, about]) => `<a href="${href}"${out(href)}><strong>${esc(name)}</strong><span>${esc(about)}</span></a>`;
  const story = (copy) => NEWS.map((s, i) => `<li><a class="story t${i % 5}" href="${esc(s.url)}" target="_blank" rel="noopener"${copy ? ' tabindex="-1"' : ''}><span><strong>${esc(s.title)}</strong>${esc(s.text)}</span><span class="from"><span><b>${esc(s.source)}</b>${esc(s.date)}</span>${ARROW}</span></a></li>`).join('\n');
  const facts = [[`${flagged} of ${passages}`, 'Wikipedia passages with a strong mark'], [n(articles), 'news articles from before 2022 tested'], [String(kinds), 'kinds of English in the test']];

  // How often people used one listed word in the news before ChatGPT, most often first.
  const bars = Object.values(pack.varieties ?? {}).filter((v) => v.seen?.crucial).map((v) => [short(v.name), 100 * v.seen.crucial / v.passages]).sort((a, b) => b[1] - a[1]).slice(0, 6);

  // Rules over the limit in the last measurement, said plainly.
  const over = measured.news.filter((v) => v.over.length);
  const except = over.length ? `, apart from ${over.map((v) => `${spell(v.over.length)} ${v.over.length === 1 ? 'rule' : 'rules'} on ${Math.max(...v.over.map((o) => o.n))} of ${v.passages} ${short(v.name)} passages`).join(' and ')}` : '';

  return {
    MENUS: MENUS.map(([name, items]) => `<details><summary>${name}${CHEV}</summary><div class="menu">${items.map(link).join('')}</div></details>`).join('\n'),
    SHEET: MENUS.map(([name, items]) => `<p>${name}</p>${items.map(([label, href]) => `<a href="${href}"${out(href)}>${esc(label)}</a>`).join('')}`).join('\n') + '<p>Developers</p><a href="/developers/">Install, code and npm</a>',
    FACTS: [0, 1, 2, 3].map(() => facts.map(([big, text], i) => `<div class="sq"><div class="f${i}"><b>${big}</b><span>${text}</span></div></div>`).join('')).join('\n'),
    FACTS_READ: facts.map((f) => f.join(' ')).join('. '),
    FAMILIES: bands.map(([title, text, groups], i) => {
      const list = rules.filter((r) => groups.includes(r.group));
      return `<details${i === 0 ? ' open' : ''}><summary><strong>${esc(title)}</strong><span>${esc(text)}</span><span class="count"><b class="t${i % 4}">${list.length} ${list.length === 1 ? 'rule' : 'rules'}</b>${CHEV}</span></summary>
<ul class="rules">${list.map((r) => `<li><span>${esc(plain(r.sign))}</span><span class="level"><span>${STATUS[r.status] ?? ''}</span><b class="${r.severity}">${cap(r.severity)}</b></span></li>`).join('\n')}</ul></details>`;
    }).join('\n'),
    STORIES: `<ul aria-label="News about AI detectors, newest first">${story(false)}</ul><ul class="copy" aria-hidden="true">${story(true)}</ul>`,
    AGES: wordGroups(WORDS), YEARS: yearLinks(WORDS),
    CHECKED: new Date(wordList.checkedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
    SOLD: SOLD.map(([big, who, text, url, from], i) => `      <a class="${['', 'green', 'pink'][i]}" href="${esc(url)}" target="_blank" rel="noopener"><b class="sum">${big}</b><h3>${esc(who)}</h3><p>${esc(text)}</p><span class="from"><span>${esc(from)}</span>${ARROW}</span></a>`).join('\n'),
    BARS: bars.map(([name, share], i) => `<div class="bar-row"><span>${esc(name)}</span><svg class="b${i}" height="26" width="100%" aria-hidden="true"><rect width="${Math.round(100 * share / bars[0][1])}%" height="26" rx="6"/></svg><b>${share.toFixed(1)}%</b></div>`).join('\n'),
    KINDS_ID,
    ESSAYS: readCards(),
    TESTED: `Every strong rule is run over writing from before 2022: Wikipedia, and news in ${spell(kinds)} kinds of English. ${flagged ? `On ${passages} Wikipedia passages ${flagged} showed a strong sign.` : `On ${passages} Wikipedia passages none showed a strong sign.`} Across ${n(articles)} news articles no rule fired on more than 2% of any kind of English${except}. Email and sales copy are not measured.`,
    WIKI_LINE: flagged ? `${passages} passages, and ${flagged} showed a strong mark.` : `${passages} passages, and not one showed a strong mark.`,
    WIKI_WORDS: n(words), KINDS_WORD: spell(kinds), FAMILY_COUNT: spell(bands.length), WORD_COUNT: String(WORDS.length),
    FIRST_YEAR: WORDS[0].year, FIRST_URL: WORDS[0].url, CHEV,
  };
}

/** Puts the measured numbers into the test results article, so nothing there is typed by hand. */
export function fillResults(md, pack) {
  const { wikipedia: w, news, date, pack: version } = measured;
  const kinds = [...news].sort((a, b) => a.name.localeCompare(b.name));
  const over = kinds.filter((v) => v.over.length);
  const values = {
    DATE: new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), PACK: version,
    PASSAGES: n(w.passages + news.reduce((s, v) => s + v.passages, 0)), FLAGGED: String(w.flagged + news.reduce((s, v) => s + v.flagged, 0)),
    WIKI_FLAGGED: String(w.flagged), WIKI_PASSAGES: String(w.passages), WIKI_WORDS: n(w.words), WIKI_RATE: (100 * w.flagged / w.passages).toFixed(1),
    WIKI_LINE: w.flagged ? `${w.flagged} showed a strong sign.` : 'Not one showed a strong sign.', KINDS: spell(kinds.length),
    TABLE: `| Kind of English | Articles | Passages | Words | With a strong sign |\n| --- | --- | --- | --- | --- |\n${kinds.map((v) => `| ${short(v.name)} | ${v.articles} | ${v.passages} | ${n(v.words)} | ${v.flagged} |`).join('\n')}`,
    ROWS: kinds.map((v) => `${short(v.name)} news, ${v.passages} passages | ${(100 * v.flagged / v.passages).toFixed(1)}`).join('\n'),
    OVER: over.length ? `Today that holds, except on ${over.map((v) => `${short(v.name)} news, where ${spell(v.over.length)} ${v.over.length === 1 ? 'rule' : 'rules'} fired on ${Math.max(...v.over.map((o) => o.n))} of ${v.passages} passages`).join(', and ')}. With so few passages one article is already over the limit, so we left those rules as they are until more are measured.` : 'Today that holds for all of them.',
    CRUCIAL: Object.values(pack.varieties ?? {}).filter((v) => v.seen?.crucial).map((v) => [short(v.name), 100 * v.seen.crucial / v.passages, v.passages]).sort((a, b) => b[1] - a[1]).map(([name, share, p]) => `${name}, ${p} passages | ${share.toFixed(1)}`).join('\n'),
  };
  return md.replace(/\{\{([A-Z_]+)\}\}/g, (all, k) => { if (!(k in values)) throw new Error(`The test results article has an unknown ${all}`); return values[k]; });
}
