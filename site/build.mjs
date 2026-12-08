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
for (const [name, family] of [['bricolage', 'bricolage-grotesque'], ['literata', 'literata']]) {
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

const page = readFileSync(new URL('src/index.html', here), 'utf8')
  .replace('{{SAMPLE}}', () => esc(SAMPLE))
  .replace('{{RULE_COUNT}}', String(rules.length))
  .replace('{{PACK_VERSION}}', DEFAULT_PACK.version)
  .replace('{{GROUPS}}', () => html);
writeFileSync(new URL('index.html', out), page);

writeFileSync(new URL('404.html', out), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page not found | Chisel</title><link rel="stylesheet" href="/style.css"></head><body><main class="hero"><h1>That page is not here.</h1><p class="lede"><a href="/">Go to the Chisel page</a></p></main></body></html>\n`);
writeFileSync(new URL('favicon.svg', out), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="4" fill="#14191c"/><path d="M13 5h6v12h-6z" fill="#f3c445"/><path d="M12 18h8l-1 9h-6z" fill="#e6e8e3"/></svg>\n');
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
