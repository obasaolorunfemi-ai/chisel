// Builds site/public from site/src, the built library and the rulepack. Run with `npm run site`.
// Three pages share one header and footer: the home page, the checker (/check/) and the developer page (/developers/).
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, readdirSync } from 'node:fs';
import { DEFAULT_PACK, lint } from '../dist/index.js';
import { esc, groupsHtml, shownRules } from './src/rules.js';
import { NEWS } from './src/news.js';
import { INSIGHTS, renderEssay } from './src/insights.js';

const here = new URL('.', import.meta.url);
const root = new URL('..', here);
const out = new URL('public/', here);
rmSync(out, { recursive: true, force: true });
for (const dir of ['lib/', 'fonts/', 'check/', 'developers/', 'insights/', ...INSIGHTS.map((i) => `insights/${i.slug}/`)]) mkdirSync(new URL(dir, out), { recursive: true });

for (const f of readdirSync(new URL('dist/', root))) if (f.endsWith('.js')) copyFileSync(new URL(`dist/${f}`, root), new URL(`lib/${f}`, out));
for (const [name, family] of [['headline', 'stack-sans-headline'], ['text', 'stack-sans-text']]) {
  copyFileSync(new URL(`node_modules/@fontsource-variable/${family}/files/${family}-latin-wght-normal.woff2`, root), new URL(`fonts/${name}.woff2`, out));
  copyFileSync(new URL(`node_modules/@fontsource-variable/${family}/LICENSE`, root), new URL(`fonts/${name}-LICENSE.txt`, out));
}
for (const f of ['style.css', 'app.js', 'rules.js', 'essay.js']) copyFileSync(new URL(`src/${f}`, here), new URL(f, out));
// The copy served if the live one cannot be fetched.
copyFileSync(new URL('packs/default.json', root), new URL('pack.json', out));

const SAMPLE = `Certainly! Here is a draft for your page.

In today's fast paced world, our new app serves as a testament to our commitment to seamless payments. It is not just a wallet, but a pivotal partner in your financial journey. Experts argue that it plays a vital role in the evolving landscape.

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
  ['Model habits', 'Favourite words, showy verbs and the same sentence shapes.', ['AI vocabulary', 'negative parallelism', 'avoided plain verbs', 'formulaic endings', 'punctuation', 'style', 'watched phrases']],
];
const covered = new Set(BANDS.flatMap((b) => b[2]));
const missed = [...groups].filter((g) => !covered.has(g));
if (missed.length) throw new Error(`No switch covers: ${missed.join(', ')}`);

const band = (title, text, attrs) => `        <li><label><span class="sw-text"><strong>${title}</strong><span class="count">${text} <span class="found"></span></span></span><input type="checkbox" role="switch" ${attrs}></label></li>`;
const switches = [
  ...BANDS.map(([title, text, g]) => band(title, text, `checked data-groups="${esc(g.join('|'))}"`)),
  band('Marketing house style', 'Extra bans for sales copy, British spelling included.', 'id="house" data-style="marketing"'),
  band('Writing for American readers', 'Wording they may find unusual, such as “kindly revert”. A choice of audience, never a sign of AI.', 'id="american" data-style="american readers"'),
].join('\n');

const catches = BANDS.map(([title, text, g], i) => {
  const n = rules.filter((r) => g.includes(r.group)).length;
  return `      <li><details class="drop c${i % 6}">
        <summary><strong>${title}</strong><span>${text}</span><em>${n} ${n === 1 ? 'rule' : 'rules'}</em></summary>
        <div class="rules">
${groupsHtml(DEFAULT_PACK, g)}
        </div>
      </details></li>`;
}).join('\n');

// The kinds of English the pack has measured. Their ordinary words stop counting towards a strong mark.
const varieties = Object.entries(DEFAULT_PACK.varieties ?? {}).map(([id, v]) => `<option value="${esc(id)}">${esc(v.name)}</option>`).join('');

// The news slider loops by itself. The cards are written twice so the loop has no seam; the second set is hidden from screen readers.
const cards = (copy) => NEWS.map((n, i) => `          <li class="story s${i % 4}"><article${copy ? '' : ` aria-label="${esc(n.title)}"`}>
            <p class="story-meta">${esc(n.date)}<span>${esc(n.source)}</span></p>
            <h3>${esc(n.title)}</h3>
            <p>${esc(n.text)}</p>
            <a href="${esc(n.url)}" rel="noopener"${copy ? ' tabindex="-1"' : ''}>Read the story<span class="sr">: ${esc(n.title)}, ${esc(n.source)}</span></a>
          </article></li>`).join('\n');
const news = `        <ul class="loop-set" aria-label="News about AI detectors, newest first">\n${cards(false)}\n        </ul>\n        <ul class="loop-set" aria-hidden="true">\n${cards(true)}\n        </ul>`;

// A specimen for the home page, marked by the real library when the site is built.
const SPECIMEN = 'Certainly! Our new app serves as a testament to seamless payments. Experts argue it plays a vital role. I hope this helps!';
function specimen() {
  const found = lint(SPECIMEN, { format: 'plain' }).findings.sort((a, b) => a.start - b.start || b.end - a.end);
  const RANK = { unambiguous: 3, strong: 2, weak: 1 };
  const spans = [];
  for (const f of found) {
    const last = spans[spans.length - 1];
    if (last && f.start < last.end) { last.end = Math.max(last.end, f.end); if (RANK[f.severity] > RANK[last.severity]) last.severity = f.severity; }
    else spans.push({ start: f.start, end: f.end, severity: f.severity });
  }
  let html = '', at = 0;
  for (const s of spans) { html += esc(SPECIMEN.slice(at, s.start)) + `<mark class="m-${s.severity}">${esc(SPECIMEN.slice(s.start, s.end))}</mark>`; at = s.end; }
  return { html: html + esc(SPECIMEN.slice(at)), count: spans.length };
}
const spec = specimen();

const NAV = [
  ['/check/', 'Check a draft', 'check'],
  ['/#news', 'Why', ''],
  ['/#catches', 'What it catches', ''],
  ['/#limits', 'Limits', ''],
  ['/insights/', 'Insights', 'insights'],
  ['/developers/', 'Developers', 'developers'],
  ['https://research.extrafemi.com/read/chisel', 'Paper', ''],
  ['https://github.com/obasaolorunfemi-ai/chisel', 'GitHub', ''],
];
const header = (page) => `<a class="skip" href="#main">Skip to the content</a>
<header class="bar">
  <a class="brand" href="/">Chisel</a>
  <button class="burger" type="button" aria-expanded="false" aria-controls="nav"><span aria-hidden="true"></span><span class="sr">Menu</span></button>
  <nav id="nav" aria-label="Main">
${NAV.map(([href, label, id]) => `    <a href="${href}"${id && id === page ? ' aria-current="page"' : ''}>${label}</a>`).join('\n')}
  </nav>
</header>`;

// The footer mark: six blocks, each cut at a slant like a chisel edge. They rise one after another when the footer comes into view,
// and a chip flies off each cut edge.
const BLOCKS = [['M0 28 28 0H98V160H0Z', 49, 'C', 0, 28], ['M102 40 122 20H200V160H102Z', 151, 'h', 102, 40], ['M204 60 224 40H262V160H204Z', 233, 'i', 204, 60], ['M266 24 290 0H364V160H266Z', 315, 's', 266, 24], ['M368 34 390 12H466V160H368Z', 417, 'e', 368, 34], ['M470 52 492 30H612V160H470Z', 541, 'l', 470, 52]];
const footer = `<footer>
  <svg class="blocks" viewBox="0 -72 612 232" role="img" aria-label="Chisel" preserveAspectRatio="xMidYMax meet">
${BLOCKS.map(([d, x, ch, cx, cy]) => `    <g class="k"><path d="${d}"/><text x="${x}" y="140">${ch}</text><path class="chip" d="M${cx} ${cy}l10 -10 4 10Z"/></g>`).join('\n')}
  </svg>
  <div class="foot-row">
    <p>Open source under the MIT licence, from <a href="https://labs.extrafemi.com">Extrafemi Labs</a>.</p>
    <nav aria-label="Footer">
      <a href="/check/">Check a draft</a>
      <a href="/developers/">For developers</a>
      <a href="/insights/">Insights</a>
      <a href="https://research.extrafemi.com/read/chisel">Technical paper</a>
      <a href="https://github.com/obasaolorunfemi-ai/chisel">Source code</a>
      <a href="https://www.npmjs.com/package/@extrafemi-ai/chisel">npm package</a>
      <a href="https://github.com/obasaolorunfemi-ai/chisel/security">Report a security problem</a>
    </nav>
  </div>
</footer>`;

const SITE = 'https://chisel.extrafemi.com';
const attr = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
function head({ title, description, path, type = 'website', image = '/insights/chisel-card.jpg', imageAlt = 'Chisel: a plain writing check for drafts written with AI', article, ld = [] }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="https://chisel.extrafemi.com${path}">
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
<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">
${article ? `<meta property="article:published_time" content="${article.published}">
<meta property="article:modified_time" content="${article.modified}">
<meta property="article:author" content="${attr(article.author)}">
${article.tags.map((t) => `<meta property="article:tag" content="${attr(t)}">`).join('\n')}
<meta name="author" content="${attr(article.author)}">` : ''}
${ld.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n')}
<meta name="theme-color" content="#1537c4">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/headline.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/text.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
<script type="module" src="/app.js"></script>
</head>`;
}

const PAGES = [
  { src: 'index.html', out: 'index.html', page: 'home', path: '/', title: 'Chisel | A plain writing check for drafts written with AI', description: 'Paste a draft and see the words that make it read like a machine wrote it: leftover chat replies, unfilled blanks, stock phrases. Your text stays in your browser.' },
  { src: 'check.html', out: 'check/index.html', page: 'check', path: '/check/', title: 'Check a draft | Chisel', description: 'Paste your writing and see what makes it read like a machine wrote it, and why. Nothing you paste leaves your browser.' },
  { src: 'developers.html', out: 'developers/index.html', page: 'developers', path: '/developers/', title: 'For developers | Chisel', description: 'Install Chisel from npm or run it on the command line. No dependencies, rules that update themselves, and it works offline.' },
];
for (const p of PAGES) {
  const html = readFileSync(new URL(`src/${p.src}`, here), 'utf8')
    .replace('{{HEAD}}', () => head(p))
    .replace('{{HEADER}}', () => header(p.page))
    .replace('{{FOOTER}}', () => footer)
    .replace('{{SAMPLE}}', () => esc(SAMPLE))
    .replaceAll('{{RULE_COUNT}}', String(rules.length))
    .replaceAll('{{PACK_VERSION}}', DEFAULT_PACK.version)
    .replace('{{SWITCHES}}', () => switches)
    .replace('{{CATCHES}}', () => catches)
    .replace('{{NEWS}}', () => news)
    .replace('{{SPECIMEN}}', () => spec.html)
    .replace('{{SPECIMEN_COUNT}}', String(spec.count))
    .replace('{{VARIETIES}}', () => varieties)
    .replace('{{ENGLISH_HIDDEN}}', () => (varieties ? '' : ' hidden'));
  const left = html.match(/\{\{[A-Z_]+\}\}/);
  if (left) throw new Error(`${p.src} has an unfilled ${left[0]}`);
  writeFileSync(new URL(p.out, out), html);
}

// Insights: essays shared with Extrafemi Research, one markdown file each in src/insights/.
const essays = INSIGHTS.map((i) => ({ ...i, ...renderEssay(readFileSync(new URL(`src/insights/${i.slug}.md`, here), 'utf8')) }));
for (const f of readdirSync(new URL('src/insights/', here))) if (/\.(png|jpe?g|webp)$/.test(f)) copyFileSync(new URL(`src/insights/${f}`, here), new URL(`insights/${f}`, out));
for (const e of essays) {
  const path = `/insights/${e.slug}/`;
  writeFileSync(new URL(`insights/${e.slug}/index.html`, out), `${head({
    title: `${e.seoTitle ?? e.title} | Chisel`, description: e.description ?? e.summary, path, type: 'article',
    image: `/insights/${e.slug}-card.jpg`, imageAlt: `${e.title}: ${e.standfirst ?? ''}`,
    article: { published: e.published, modified: e.modified ?? e.published, author: e.author, tags: e.tags ?? [] },
    ld: [
      { '@context': 'https://schema.org', '@type': 'Article', headline: e.title, alternativeHeadline: e.standfirst, description: e.description ?? e.summary,
        image: [`${SITE}/insights/${e.slug}-card.jpg`], datePublished: e.published, dateModified: e.modified ?? e.published,
        author: [{ '@type': 'Person', name: e.author, url: 'https://research.extrafemi.com' }],
        publisher: { '@type': 'Organization', name: 'Extrafemi', url: 'https://extrafemi.com' },
        mainEntityOfPage: `${SITE}${path}`, url: `${SITE}${path}`, inLanguage: 'en', isAccessibleForFree: true, keywords: (e.tags ?? []).join(', '),
        isPartOf: { '@type': 'WebSite', name: 'Chisel', url: SITE } },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Chisel', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Insights', item: `${SITE}/insights/` },
        { '@type': 'ListItem', position: 3, name: e.title, item: `${SITE}${path}` }] },
    ],
  })}
<body>
${header('insights')}
<main id="main">
<article class="essay">
  <header class="essay-head">
    <p class="kicker"><a href="/insights/">Insights</a> · ${e.kicker} · ${e.date}</p>
    <h1>${esc(e.title)}</h1>
    ${e.standfirst ? `<p class="lead">${esc(e.standfirst)}</p>` : ''}
    <p class="byline">${esc(e.byline)}</p>
  </header>
  <div class="essay-wrap">
    <div class="essay-body">
      <details class="essay-toc"><summary>In this essay: ${e.toc.length} sections</summary><nav aria-label="In this essay"><ol>${e.toc.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')}</ol></nav></details>
      <p class="essay-meta">${e.meta}</p>
${e.html}
    </div>
  </div>
</article>
</main>
${footer}
<script src="/essay.js" defer></script>
</body>
</html>
`);
}
writeFileSync(new URL('insights/index.html', out), `${head({ title: 'Insights | Chisel', description: 'Essays on AI writing detectors, the people they flag, and what can be checked instead.', path: '/insights/' })}
<body>
${header('insights')}
<main id="main">
<section class="page-head"><h1>Insights</h1><p class="lead">Essays on AI writing detectors, the people they flag, and what can be checked instead. Every number links to where it came from.</p></section>
<section class="essay-list">
<ul>
${essays.map((e) => `  <li><article><p class="kicker">${e.kicker} · ${e.date}</p><h2><a href="/insights/${e.slug}/">${esc(e.title)}</a></h2><p>${esc(e.summary)}</p></article></li>`).join('\n')}
</ul>
</section>
</main>
${footer}
</body>
</html>
`);

writeFileSync(new URL('404.html', out), `${head({ title: 'Page not found | Chisel', description: 'That page is not here.', path: '/404' })}\n<body>\n${header('')}\n<main id="main"><section class="page-head"><h1>That page is not here.</h1><p class="lead"><a href="/">Go to the Chisel home page</a> or <a href="/check/">check a draft</a>.</p></section></main>\n${footer}\n</body>\n</html>\n`);
writeFileSync(new URL('favicon.svg', out), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#1537c4"/><path d="M8 14 14 8H24V24H8Z" fill="#ffd21f"/></svg>\n');
writeFileSync(new URL('robots.txt', out), 'User-agent: *\nAllow: /\nSitemap: https://chisel.extrafemi.com/sitemap.xml\n');
writeFileSync(new URL('sitemap.xml', out), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...PAGES.map((p) => p.path), '/insights/', ...INSIGHTS.map((i) => `/insights/${i.slug}/`)].map((p) => `<url><loc>https://chisel.extrafemi.com${p}</loc>${(INSIGHTS.find((i) => `/insights/${i.slug}/` === p) ?? {}).modified ? `<lastmod>${INSIGHTS.find((i) => `/insights/${i.slug}/` === p).modified}</lastmod>` : ''}</url>`).join('')}</urlset>\n`);
// The check runs in the browser. The page may only talk to its own site, to fetch the current rules.
writeFileSync(new URL('_headers', out), `/*
  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Strict-Transport-Security: max-age=31536000
`);
console.log(`site/public built: ${PAGES.length + 1 + INSIGHTS.length} pages, ${rules.length} rules, pack ${DEFAULT_PACK.version}`);
