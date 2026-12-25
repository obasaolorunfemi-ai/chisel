// Builds site/public from site/src, the built library and the rulepack. Run with `npm run site`.
// Every page shares one header, one footer and site.css. Every page but the home page adds pages.css. home.mjs makes the parts that come from data.
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, readdirSync } from 'node:fs';
import { DEFAULT_PACK } from '../dist/index.js';
import { fillResults, homeParts, readCards, wordList } from './home.mjs';
import { esc, shownRules } from './src/rules.js';
import { ERA_ART } from './eras.mjs';
import { INSIGHTS, byline, paperToEssay, renderEssay } from './src/insights.js';

const here = new URL('.', import.meta.url);
const root = new URL('..', here);
const out = new URL('public/', here);
const widths = JSON.parse(readFileSync(new URL('src/widths.json', here), 'utf8')); // measured once in a browser
rmSync(out, { recursive: true, force: true });
for (const dir of ['lib/', 'fonts/', 'eras/', 'check/', 'developers/', 'words/', 'insights/', ...INSIGHTS.map((i) => `insights/${i.slug}/`)]) mkdirSync(new URL(dir, out), { recursive: true });

for (const f of readdirSync(new URL('dist/', root))) if (f.endsWith('.js')) copyFileSync(new URL(`dist/${f}`, root), new URL(`lib/${f}`, out));
for (const [name, family, file] of [['serif', 'newsreader', 'opsz-normal'], ['serif-italic', 'newsreader', 'wght-italic'], ['sans', 'instrument-sans', 'wght-normal']]) {
  copyFileSync(new URL(`node_modules/@fontsource-variable/${family}/files/${family}-latin-${file}.woff2`, root), new URL(`fonts/${name}.woff2`, out));
  copyFileSync(new URL(`node_modules/@fontsource-variable/${family}/LICENSE`, root), new URL(`fonts/${name}-LICENSE.txt`, out));
}
// The type of each period, used by the word card and the words page. All are open licences, kept beside the files.
for (const [name, family, weight] of [['uncial', 'uncial-antiqua', 400], ['blackletter', 'unifrakturcook', 700], ['fell', 'im-fell-english', 400], ['fell-double', 'im-fell-double-pica', 400], ['caslon-display', 'libre-caslon-display', 400], ['caslon', 'libre-caslon-text', 400], ['ultra', 'ultra', 400], ['old-standard', 'old-standard-tt', 400], ['limelight', 'limelight', 400], ['josefin', 'josefin-sans', 400], ['shrikhand', 'shrikhand', 400], ['pixel', 'press-start-2p', 400], ['marker', 'permanent-marker', 400]]) {
  copyFileSync(new URL(`node_modules/@fontsource/${family}/files/${family}-latin-${weight}-normal.woff2`, root), new URL(`fonts/${name}.woff2`, out));
  copyFileSync(new URL(`node_modules/@fontsource/${family}/LICENSE`, root), new URL(`fonts/${name}-LICENSE.txt`, out));
}
for (const f of ['site.css', 'eras.css', 'pages.css', 'menu.js', 'app.js', 'essay.js', 'home.js', 'dates.js']) copyFileSync(new URL(`src/${f}`, here), new URL(f, out));
writeFileSync(new URL('words.js', out), readFileSync(new URL('src/words.js', here), 'utf8').replace('/*{{LIST}}*/[]', () => JSON.stringify(wordList.words)).replace('/*{{WIDTHS}}*/{}', () => JSON.stringify(widths.words)));
for (const [name, art] of Object.entries(ERA_ART)) writeFileSync(new URL(`eras/${name}.svg`, out), art);
writeFileSync(new URL('eras.css', out), readFileSync(new URL('src/eras.css', here), 'utf8') + Object.entries(widths.eras).map(([id, n]) => `.w-era-${id} { --n: ${n}; }`).join(' ') + '\n');
// The copies served if the live ones cannot be fetched.
copyFileSync(new URL('packs/words.json', root), new URL('words.json', out));
copyFileSync(new URL('packs/default.json', root), new URL('pack.json', out));

const SAMPLE = `Certainly! Here is a draft for your page.

In today's fast paced world, our new app serves as a testament to our commitment to seamless payments. It is not just a wallet, but a pivotal partner — one that grows with your financial journey. Experts argue that it plays a vital role in the evolving landscape.

Call us on [Your Phone Number] or visit https://example.com/?utm_source=chatgpt.com to learn more.

I hope this helps!`;

const rules = shownRules(DEFAULT_PACK);
const groups = new Set(rules.map((r) => r.group));

// The families of signs. Every rule group belongs to exactly one. On the checker each is a switch; on the home page, a dropdown.
const BANDS = [
  ['Chat leftovers', 'Replies, refusals and tags pasted along with the answer.', ['chat leftovers', 'tool residue', 'markdown leftovers']],
  ['Blanks never filled', 'Placeholders such as a phone number nobody typed in.', ['placeholders']],
  ['Praise without proof', 'Phrases that say a thing matters without saying why.', ['inflated significance', 'promotional tone', 'media coverage claims', 'superficial analysis']],
  ['Claims with no source', 'Experts argue, studies show, and nobody is named.', ['vague wording', 'hedging disclaimers']],
  ['Warm ups and padding', 'Lines that announce the point or stretch it out.', ['signposting', 'filler']],
  ['Model habits', 'Favourite words, showy verbs and the same sentence shapes.', ['AI vocabulary', 'negative parallelism', 'avoided plain verbs', 'formulaic endings', 'style', 'watched phrases']],
  ['Em dashes', 'The long dash that joins two thoughts, however it is typed.', ['punctuation']],
];
const covered = new Set(BANDS.flatMap((b) => b[2]));
const missed = [...groups].filter((g) => !covered.has(g));
if (missed.length) throw new Error(`No switch covers: ${missed.join(', ')}`);

const band = (title, text, attrs) => `        <li><label><span class="sw-text"><strong>${title}</strong><span class="sw-note">${text} <span class="found"></span></span></span><input type="checkbox" role="switch" ${attrs}></label></li>`;
const switches = [
  ...BANDS.map(([title, text, g]) => band(title, text, `checked data-groups="${esc(g.join('|'))}"`)),
  band('Missing punctuation', 'Full stops, commas and apostrophes that were left out. A slip, never a sign of AI.', 'checked id="punctuation" data-style="punctuation"'),
  band('Marketing house style', 'Extra bans for sales copy, British spelling included.', 'id="house" data-style="marketing"'),
  band('Writing for American readers', 'Wording they may find unusual, such as “kindly revert”. A choice of audience, never a sign of AI.', 'id="american" data-style="american readers"'),
].join('\n');

// The kinds of English the pack has measured. Their ordinary words stop counting towards a strong mark.
const varieties = Object.entries(DEFAULT_PACK.varieties ?? {}).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([id, v]) => `<option value="${esc(id)}">${esc(v.name)}</option>`).join('');

const parts = homeParts(DEFAULT_PACK, BANDS);
const LOGO = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 22V10L10 2h12v20z"/></svg>';
const header = `<a class="skip" href="#main">Skip to the content</a>
<header class="top">
  <a class="brand" href="/">${LOGO}Chisel</a>
  <nav class="links" aria-label="Main">
${parts.MENUS}
    <a href="/developers/">Developers</a>
  </nav>
  <div class="ends">
    <a class="btn" href="/check/">Check a draft</a>
    <details class="burger"><summary aria-label="Menu"><svg width="20" height="14" viewBox="0 0 20 14" aria-hidden="true"><path class="lines" d="M0 1h20M0 7h20M0 13h20"/><path class="cross" d="M3 0l14 14M17 0 3 14"/></svg></summary>
      <nav class="sheet" aria-label="Menu">
${parts.SHEET}
      </nav>
    </details>
  </div>
</header>`;
const footer = `<footer>
  <div class="foot">
    <p class="tagline">A second look at your writing. The last word is yours.</p>
    <nav aria-label="Use it"><p>Use it</p><a href="/check/">Check a draft</a><a href="/check/#own">Check my own writing</a><a href="/words/">How old the words are</a><a href="/developers/">For developers</a></nav>
    <nav aria-label="How it works"><p>How it works</p><a href="/#how">Before and after</a><a href="/#catches">What it catches</a><a href="/#proof">Test results</a><a href="/#limits">Limits</a></nav>
    <nav aria-label="Insights"><p>Insights</p><a href="/#news">Why it exists</a><a href="/insights/a-score-is-not-evidence/">A score is not evidence</a><a href="/insights/pangram-ai-words/">Pangram’s AI words</a><a href="/insights/scholars-work-sold-to-train-ai/">Scholars’ work sold</a><a href="/insights/test-results/">Test results</a><a href="/insights/chisel-technical-paper/">Technical paper</a><a href="/insights/">All insights</a></nav>
  </div>
  <div class="small"><span>Open source under the MIT licence, from <a href="https://labs.extrafemi.com" target="_blank" rel="noopener">Extrafemi <i>Labs</i></a></span><span>Nothing you paste is sent anywhere</span></div>
  <div class="giant" aria-hidden="true">Chisel</div>
</footer>`;

const SITE = 'https://chisel.extrafemi.com';
const attr = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
function head({ title, description, path, type = 'website', image = '/insights/chisel-card.jpg', imageAlt = 'Chisel: a plain writing check for drafts written with AI', article, ld = [], index = true, js = 'menu.js', home = false, eras = false }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
${index ? `<link rel="canonical" href="${SITE}${path}">` : ''}
<meta property="og:type" content="${type}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="https://chisel.extrafemi.com${path}">
<meta property="og:site_name" content="Chisel">
<meta property="og:locale" content="en_GB">
<meta property="og:image" content="${SITE}${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${attr(imageAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${SITE}${image}">
<meta name="twitter:image:alt" content="${attr(imageAlt)}">
<meta name="robots" content="${index ? 'index, follow, max-snippet:-1, max-image-preview:large' : 'noindex, follow'}">
${article ? `<meta property="article:published_time" content="${article.published}">
<meta property="article:modified_time" content="${article.modified}">
${article.authors.map((a) => `<meta property="article:author" content="${attr(a.name)}">`).join('\n')}
${article.tags.map((t) => `<meta property="article:tag" content="${attr(t)}">`).join('\n')}
<meta name="author" content="${attr(article.authors.map((a) => a.name).join(', '))}">` : ''}
${ld.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n')}
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
${['serif', 'sans'].map((f) => `<link rel="preload" href="/fonts/${f}.woff2" as="font" type="font/woff2" crossorigin>`).join('\n')}
<link rel="stylesheet" href="/site.css">${eras ? '\n<link rel="stylesheet" href="/eras.css">' : ''}${home ? '' : '\n<link rel="stylesheet" href="/pages.css">'}
<script type="module" src="/${js}"></script>
</head>`;
}

// What each page is, for search engines. Only facts the pages themselves show.
const ORG = { '@type': 'Organization', name: 'Extrafemi Labs', url: 'https://labs.extrafemi.com' };
const crumbs = (...steps) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Chisel', '/'], ...steps].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${path}` })) });
const app = (more) => ({ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Chisel', url: `${SITE}/check/`, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, license: 'https://opensource.org/license/mit', publisher: ORG, ...more });

const PAGES = [
  { src: 'index.html', out: 'index.html', page: 'home', path: '/', js: 'home.js', home: true, eras: true, title: 'Chisel: a free AI writing check that shows its reasons', description: 'Accused of using AI over words you always used? Chisel shows which wording stands out and says why, with no score. Free, and your text stays in your browser.',
    ld: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Chisel', url: `${SITE}/`, inLanguage: 'en', publisher: { ...ORG, logo: `${SITE}/icon-512.png` } }, app({ description: 'Shows which wording in a draft reads like AI writing, and why. It gives no score.' })] },
  { src: 'check.html', out: 'check/index.html', page: 'check', path: '/check/', js: 'app.js', title: 'Check your writing for AI wording, free | Chisel', description: 'Paste a draft to see the words and habits that read like AI, with a reason for each and a way to fix it. No sign up, no score, and nothing you paste is sent.',
    ld: [app({ description: 'Paste a draft and see the wording that reads like AI, with a reason for each mark.' }), crumbs(['Check a draft', '/check/'])] },
  { src: 'developers.html', out: 'developers/index.html', page: 'developers', path: '/developers/', js: 'app.js', title: 'AI writing linter for npm and the command line | Chisel', description: 'Install Chisel from npm or run it on the command line. It marks AI wording in text, has no dependencies, works offline and keeps its rules up to date.',
    ld: [{ '@context': 'https://schema.org', '@type': 'SoftwareSourceCode', name: '@extrafemi-ai/chisel', codeRepository: 'https://github.com/obasaolorunfemi-ai/chisel', programmingLanguage: 'TypeScript', runtimePlatform: 'Node.js', license: 'https://opensource.org/license/mit', url: `${SITE}/developers/` }, crumbs(['For developers', '/developers/'])] },
  { src: 'words.html', out: 'words/index.html', page: 'words', path: '/words/', js: 'dates.js', eras: true, image: '/insights/words-card.jpg', imageAlt: 'Word cards in the style of the time each word was first used', title: `Is “delve” an AI word? ${parts.WORD_COUNT} flagged words and their age | Chisel`, description: 'Delve, tapestry, testament and other words people call AI words, each with its first known use and a real sentence from Chaucer, Shakespeare, Austen and others.',
    ld: [{ '@context': 'https://schema.org', '@type': 'DefinedTermSet', name: 'Words people are accused of using AI over', url: `${SITE}/words/`, hasDefinedTerm: wordList.words.map((w) => ({ '@type': 'DefinedTerm', name: w.word, url: `${SITE}/words/#${w.word.replace(/ /g, '-')}`, description: w.year ? `First known use: ${w.year}, from the Merriam-Webster dictionary.` : 'In writing by people from before 2022.' })) }, crumbs(['How old the words are', '/words/'])] },
];
for (const p of PAGES) {
  let html = readFileSync(new URL(`src/${p.src}`, here), 'utf8')
    .replace('{{HEAD}}', () => head(p))
    .replace('{{HEADER}}', () => header)
    .replace('{{FOOTER}}', () => footer)
    .replace('{{SAMPLE}}', () => esc(SAMPLE))
    .replaceAll('{{RULE_COUNT}}', String(rules.length))
    .replaceAll('{{PACK_VERSION}}', DEFAULT_PACK.version)
    .replace('{{SWITCHES}}', () => switches)
    .replace('{{VARIETIES}}', () => varieties)
    .replace('{{ENGLISH_HIDDEN}}', () => (varieties ? '' : ' hidden'));
  for (const [k, v] of Object.entries(parts)) html = html.replaceAll(`{{${k}}}`, () => v);
  const left = html.match(/\{\{[A-Z_]+\}\}/);
  if (left) throw new Error(`${p.src} has an unfilled ${left[0]}`);
  writeFileSync(new URL(p.out, out), html);
}

// Insights: essays shared with Extrafemi Research, one markdown file each in src/insights/.
const source = (i) => {
  const md = readFileSync(new URL(i.file ?? `src/insights/${i.slug}.md`, i.file ? new URL('src/insights/', here) : here), 'utf8');
  return i.kicker === 'Technical paper' ? paperToEssay(md) : i.slug === 'test-results' ? fillResults(md, DEFAULT_PACK) : md;
};
const essays = INSIGHTS.map((i) => ({ ...i, ...renderEssay(source(i)) }));
for (const f of readdirSync(new URL('src/insights/', here))) if (/\.(png|jpe?g|webp)$/.test(f)) copyFileSync(new URL(`src/insights/${f}`, here), new URL(`insights/${f}`, out));
for (const e of essays) {
  const path = `/insights/${e.slug}/`;
  writeFileSync(new URL(`insights/${e.slug}/index.html`, out), `${head({
    title: `${e.seoTitle ?? e.title} | Chisel`, description: e.description ?? e.summary, path, type: 'article',
    image: `/insights/${e.slug}-card.jpg`, imageAlt: `${e.title}: ${e.standfirst ?? ''}`,
    js: 'essay.js', article: { published: e.published, modified: e.modified ?? e.published, authors: e.authors, tags: e.tags ?? [] },
    ld: [
      { '@context': 'https://schema.org', '@type': 'Article', headline: e.title, alternativeHeadline: e.standfirst, description: e.description ?? e.summary,
        image: [`${SITE}/insights/${e.slug}-card.jpg`], datePublished: e.published, dateModified: e.modified ?? e.published,
        author: e.authors.map((a) => ({ '@type': 'Person', name: a.name, honorificSuffix: a.degree, url: 'https://research.extrafemi.com' })), ...(e.research ? { sameAs: e.research } : {}),
        publisher: { '@type': 'Organization', name: 'Extrafemi Research', url: 'https://research.extrafemi.com' },
        mainEntityOfPage: `${SITE}${path}`, url: `${SITE}${path}`, inLanguage: 'en', isAccessibleForFree: true, keywords: (e.tags ?? []).join(', '),
        isPartOf: { '@type': 'WebSite', name: 'Chisel', url: SITE } },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Chisel', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Insights', item: `${SITE}/insights/` },
        { '@type': 'ListItem', position: 3, name: e.title, item: `${SITE}${path}` }] },
    ],
  })}
<body>
${header}
<main id="main">
<article>
  <header class="essay-head${e.title.length > 60 ? ' long' : e.title.length > 26 ? ' mid' : ''}">
    <p><a href="/insights/">Insights</a></p>
    <h1>${esc(e.title)}</h1>
    ${e.standfirst ? `<p class="lead">${esc(e.standfirst)}</p>` : ''}
    <p class="byline">${esc(byline(e))}</p>
    <p class="published">${e.date}${e.research ? `. Published at <a href="${e.research}" target="_blank" rel="noopener">Extrafemi Research</a>` : ''}</p>
  </header>
  <div class="essay-wrap">
    <div class="essay-body">
      <details class="toc"><summary>In this ${e.kicker === 'Technical paper' ? 'paper' : 'article'}: ${e.toc.length} sections${parts.CHEV}</summary><nav aria-label="Contents"><ol>${e.toc.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')}</ol></nav></details>
      <p class="essay-meta">${e.meta}</p>
${e.html}
    </div>
  </div>
</article>
</main>
${footer}
</body>
</html>
`);
}
writeFileSync(new URL('insights/index.html', out), `${head({ title: 'AI detectors and false accusations: essays | Chisel', description: 'Essays on AI writing detectors, the people they wrongly flag, and what can be checked instead. Every number links to its source.', path: '/insights/', ld: [crumbs(['Insights', '/insights/'])] })}
<body>
${header}
<main id="main">
<section class="page-head"><h1>Insights</h1><p class="lead">On AI writing detectors, the people they flag, and what can be checked instead. Every number links to where it came from. Some are also published at <a href="https://research.extrafemi.com/" target="_blank" rel="noopener">Extrafemi Research</a>.</p></section>
<div class="reads-page"><div class="reads-grid">
${readCards()}
</div></div>
<section class="last"><p>Keep the words that are&nbsp;yours</p><a class="btn" href="/check/">Check a draft</a></section>
</main>
${footer}
</body>
</html>
`);

writeFileSync(new URL('404.html', out), `${head({ title: 'Page not found | Chisel', description: 'That page is not here.', path: '/404', index: false })}\n<body>\n${header}\n<main id="main"><section class="page-head"><h1>That page is not here</h1><div><p class="lead">The link may be old, or typed with a slip.</p></div></section><section class="last"><p>Try one of these</p><div class="btns"><a class="btn" href="/">Go to the home page</a><a class="btn line" href="/check/">Check a draft</a></div></section></main>\n${footer}\n</body>\n</html>\n`);
// The icons are drawn once from src/icons/favicon.svg and icon.svg.
for (const f of ['favicon.svg', 'favicon.ico', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png']) copyFileSync(new URL(`src/icons/${f}`, here), new URL(f, out));
writeFileSync(new URL('site.webmanifest', out), JSON.stringify({ name: 'Chisel', short_name: 'Chisel', description: 'A free writing check that shows its reasons.', start_url: '/check/', scope: '/', display: 'standalone', background_color: '#ffffff', theme_color: '#ffffff',
  icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }));
writeFileSync(new URL('robots.txt', out), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
const UPDATED = DEFAULT_PACK.generatedAt.slice(0, 10); // the rules and the word list change what these pages say
const dated = [...PAGES.map((p) => [p.path, UPDATED]), ['/insights/', INSIGHTS.map((i) => i.modified ?? i.published).sort().at(-1)], ...INSIGHTS.map((i) => [`/insights/${i.slug}/`, i.modified ?? i.published])];
writeFileSync(new URL('sitemap.xml', out), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${dated.map(([p, d]) => `<url><loc>${SITE}${p}</loc><lastmod>${String(d).slice(0, 10)}</lastmod></url>`).join('')}</urlset>\n`);
// A plain summary for AI assistants that look for one.
writeFileSync(new URL('llms.txt', out), `# Chisel\n\n> A free writing check from Extrafemi Labs. It shows which wording in a draft reads like AI writing and gives a reason for each mark. It gives no score, and it cannot tell who wrote a text. The text stays in the browser.\n\n## Pages\n\n${[...PAGES, ...INSIGHTS.map((i) => ({ title: i.title, path: `/insights/${i.slug}/`, description: i.description ?? i.summary }))].map((p) => `- [${p.title.replace(' | Chisel', '')}](${SITE}${p.path}): ${p.description}`).join('\n')}\n- [Source code](https://github.com/obasaolorunfemi-ai/chisel): MIT licence.\n`);
// The check runs in the browser. The page may only talk to its own site, to fetch the current rules.
writeFileSync(new URL('_headers', out), `/*
  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Strict-Transport-Security: max-age=31536000
`);
console.log(`site/public built: ${PAGES.length + 1 + INSIGHTS.length} pages, ${rules.length} rules, pack ${DEFAULT_PACK.version}`);
