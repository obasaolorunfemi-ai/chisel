// Builds site/public from site/src, the built library and the rulepack. Run with `npm run site`.
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, readdirSync } from 'node:fs';
import { DEFAULT_PACK } from '../dist/index.js';

const here = new URL('.', import.meta.url);
const root = new URL('..', here);
const out = new URL('public/', here);
rmSync(out, { recursive: true, force: true });
mkdirSync(new URL('lib/', out), { recursive: true });
mkdirSync(new URL('fonts/', out), { recursive: true });

for (const f of readdirSync(new URL('dist/', root))) if (f.endsWith('.js')) copyFileSync(new URL(`dist/${f}`, root), new URL(`lib/${f}`, out));
for (const [name, family] of [['headline', 'stack-sans-headline'], ['text', 'stack-sans-text']]) {
  copyFileSync(new URL(`node_modules/@fontsource-variable/${family}/files/${family}-latin-wght-normal.woff2`, root), new URL(`fonts/${name}.woff2`, out));
  copyFileSync(new URL(`node_modules/@fontsource-variable/${family}/LICENSE`, root), new URL(`fonts/${name}-LICENSE.txt`, out));
}
for (const f of ['style.css', 'app.js']) copyFileSync(new URL(`src/${f}`, here), new URL(f, out));

const SAMPLE = `Certainly! Here is a draft for your page.

In today's fast paced world, our new app serves as a testament to our commitment to seamless payments. It is not just a wallet, but a pivotal partner in your financial journey. Experts argue that it plays a vital role in the evolving landscape.

Call us on [Your Phone Number] or visit https://example.com/?utm_source=chatgpt.com to learn more.

I hope this helps!`;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Page text carries no hyphens or long dashes.
const plain = (s) => s.replace(/An "-ing" phrase/g, 'A closing “ing” phrase');
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const STATUS = { active: 'In use', rising: 'Rising', fading: 'Fading' };

const rules = DEFAULT_PACK.rules.filter((r) => r.status !== 'candidate' && r.status !== 'retired');
const groups = new Map();
for (const r of rules) (groups.get(r.group) ?? groups.set(r.group, []).get(r.group)).push(r);
const html = [...groups].map(([name, list]) => `      <div class="group"><h3>${esc(cap(name))}</h3><ul>
${list.map((r) => `        <li>${esc(plain(r.sign))}<span>${esc(cap(r.severity))}. ${STATUS[r.status]}.</span></li>`).join('\n')}
      </ul></div>`).join('\n');

// One switch for each family of signs. Every rule group belongs to exactly one.
const BANDS = [
  ['Chat leftovers', 'Replies, refusals and tags pasted along with the answer.', ['chat leftovers', 'tool residue', 'markdown leftovers']],
  ['Blanks never filled', 'Placeholders such as a phone number nobody typed in.', ['placeholders']],
  ['Praise without proof', 'Phrases that say a thing matters without saying why.', ['inflated significance', 'promotional tone', 'media coverage claims', 'superficial analysis']],
  ['Claims with no source', 'Experts argue, studies show, and nobody is named.', ['vague wording', 'hedging disclaimers']],
  ['Model habits', 'Favourite words, showy verbs and the same sentence shapes.', ['AI vocabulary', 'negative parallelism', 'avoided plain verbs', 'formulaic endings', 'punctuation', 'style']],
];
const covered = new Set(BANDS.flatMap((b) => b[2]));
const missed = [...groups.keys()].filter((g) => !covered.has(g));
if (missed.length) throw new Error(`No switch covers: ${missed.join(', ')}`);
const band = (title, text, attrs) => `      <li><label><strong>${title}</strong><span class="count">${text} <span class="found"></span></span><input type="checkbox" role="switch" ${attrs}></label></li>`;
const bands = [
  ...BANDS.map(([title, text, g]) => band(title, text, `checked data-groups="${esc(g.join('|'))}"`)),
  band('Marketing house style', 'Extra bans for sales copy, British spelling included.', 'id="house"'),
].join('\n');

const page = readFileSync(new URL('src/index.html', here), 'utf8')
  .replace('{{SAMPLE}}', () => esc(SAMPLE))
  .replace('{{RULE_COUNT}}', String(rules.length))
  .replace('{{PACK_VERSION}}', DEFAULT_PACK.version)
  .replace('{{BANDS}}', () => bands)
  .replace('{{GROUPS}}', () => html);
writeFileSync(new URL('index.html', out), page);

writeFileSync(new URL('404.html', out), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page not found | Chisel</title><link rel="stylesheet" href="/style.css"></head><body><main class="hero"><h1>That page is not here.</h1><p class="lede"><a href="/">Go to the Chisel page</a></p></main></body></html>\n`);
writeFileSync(new URL('favicon.svg', out), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#1537c4"/><path d="M8 14 14 8H24V24H8Z" fill="#ffd21f"/></svg>\n');
writeFileSync(new URL('robots.txt', out), 'User-agent: *\nAllow: /\nSitemap: https://chisel.extrafemi.com/sitemap.xml\n');
writeFileSync(new URL('sitemap.xml', out), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://chisel.extrafemi.com/</loc></url></urlset>\n');
// The check runs in the browser and the page may not send anything: connect-src is none.
writeFileSync(new URL('_headers', out), `/*
  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Strict-Transport-Security: max-age=31536000
`);
console.log(`site/public built: ${rules.length} rules, pack ${DEFAULT_PACK.version}`);
