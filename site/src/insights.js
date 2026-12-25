// Insights: essays written in the same markdown as Extrafemi Research, so one file serves both sites.
// Supports headings, paragraphs, lists, pipe tables, images, links, bold, italics, code, and ```chart fences
// (title / subtitle / unit / decimals / series / source / note / data rows "label | value [| value]", a leading * marks the row to look at).
// Charts are drawn as SVG at build time with presentation attributes only, because the site's policy allows no inline styles.
import { esc } from './rules.js';

export const INSIGHTS = [
  {
    slug: 'a-score-is-not-evidence',
    title: 'A score is not evidence',
    date: '23 December 2026',
    kicker: 'Essay',
    cardDate: '23, December, 2026',
    research: 'https://research.extrafemi.com/read/a-score-is-not-evidence',
    summary: 'Detectors answer “did a machine write this?” with a number, and people are judged on it. The record since 2023, what goes wrong, who pays, and what a linter that quotes its reasons can and cannot do.',
    menu: 'Why detectors flag human writing',
    seoTitle: 'A score is not evidence: why AI detectors flag human writing',
    description: 'Why AI detectors such as Pangram flag human writing, why second language and African English writers pay most, and what to check instead.',
    published: '2026-12-23',
    modified: '2026-12-25',
    authors: [{ name: 'Olorunfemi Obasa', degree: 'MBA' }, { name: 'Precious Olusegun', degree: 'PhD' }],
    tags: ['AI detectors', 'AI detection false positives', 'Pangram', 'Turnitin', 'academic integrity', 'Nigerian English', 'African English', 'second language writers', 'AI training data', 'linter'],
  },
  {
    slug: 'pangram-ai-words',
    title: 'Pangram said people never use these words',
    date: '25 December 2026',
    kicker: 'Article',
    cardDate: '25, December, 2026',
    summary: 'Its guide said words such as “crucial” do not appear in human text. Then the list spread, and the page changed. The screenshots, before and after.',
    menu: 'The screenshots, before and after',
    seoTitle: 'Pangram’s AI words guide, before and after it changed',
    description: 'Pangram said words such as “crucial” do not appear in human text, then changed the page on 22 December 2026. Screenshots, archived copies and a word count.',
    published: '2026-12-25',
    authors: [{ name: 'Olorunfemi Obasa', degree: 'MBA' }, { name: 'Precious Olusegun', degree: 'PhD' }],
    tags: ['Pangram', 'AI words', 'AI detectors', 'crucial', 'delve', 'Nigerian English', 'Ghanaian English'],
  },
  {
    slug: 'scholars-work-sold-to-train-ai',
    title: 'Scholars’ work was sold to train AI',
    date: '25 December 2026',
    kicker: 'Essay',
    cardDate: '25, December, 2026',
    summary: 'What academic publishers earned from AI companies, what authors were told, and why careful academic writing now gets flagged.',
    menu: 'What publishers earned, and who was asked',
    seoTitle: 'Academic publishers sold scholars’ work to train AI',
    description: 'Taylor & Francis, Wiley and other academic publishers licensed research to AI companies. What they earned, what authors were told, and what one author might see.',
    published: '2026-12-25',
    authors: [{ name: 'Olorunfemi Obasa', degree: 'MBA' }, { name: 'Precious Olusegun', degree: 'PhD' }],
    tags: ['AI training data', 'academic publishing', 'Taylor & Francis', 'Wiley', 'Cambridge University Press', 'author rights', 'AI detectors'],
  },
  {
    slug: 'test-results',
    title: 'What Chisel gets right, and what it misses',
    date: '25 December 2026',
    kicker: 'Test results',
    cardDate: '25, December, 2026',
    summary: 'The test results in full: false alarms in each kind of English, how much AI writing it misses, and what was not tested.',
    menu: 'Every number, and its limits',
    seoTitle: 'Chisel test results: false alarms and what it misses',
    description: 'How often Chisel marks writing by people from before ChatGPT, by kind of English, how much AI writing it misses, and what has not been tested.',
    published: '2026-12-25',
    authors: [{ name: 'Olorunfemi Obasa', degree: 'MBA' }, { name: 'Precious Olusegun', degree: 'PhD' }],
    tags: ['AI detection false positives', 'benchmark', 'Nigerian English', 'Ghanaian English', 'Indian English', 'Kenyan English'],
  },
  {
    slug: 'chisel-technical-paper',
    file: '../../../docs/paper.md', // the same text as on Extrafemi Research
    title: 'Chisel: Finding the Signs of Machine Written Prose in the Open, Without a Score',
    date: 'December 2026',
    kicker: 'Technical paper',
    cardDate: 'December, 2026',
    research: 'https://research.extrafemi.com/read/chisel',
    summary: 'The full paper: how Chisel was designed and built, how the first release was tested, and what it cannot do.',
    menu: 'The full paper, on this site',
    seoTitle: 'Finding the signs of machine written prose, without a score',
    description: 'The full technical paper on Chisel: a linter that quotes each sign of machine written prose, keeps its rules as dated data and never scores a writer.',
    published: '2026-12-08',
    authors: [{ name: 'Olorunfemi Obasa', degree: 'MBA' }, { name: 'Precious Olusegun', degree: 'PhD' }],
    tags: ['machine generated text', 'linting', 'AI detection', 'false positives', 'writing quality', 'research integrity'],
  },
];

/** The paper keeps its own front matter in docs/paper.md. This puts it in the shape renderEssay reads. */
export const paperToEssay = (md) => {
  const at = md.indexOf('## Abstract');
  return `# ${md.slice(2, md.indexOf('\n'))}

Olorunfemi Obasa, MBA and Precious Olusegun, PhD

*Extrafemi Research Paper No. 26-012, version 1.0, December 2026. It describes Chisel 0.1.0, the first release. Much has been built and measured since: see the [test results](/insights/test-results/).*

---

${md.slice(at)}`;
};
export const byline = (x) => x.authors.map((a) => `${a.name}, ${a.degree}`).join(' and ');

const inline = (s) => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1" loading="lazy">')
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${u}"${/^https?:/.test(u) && !u.startsWith('https://chisel.extrafemi.com') ? ' rel="noopener"' : ''}>${t}</a>`)
  .replace(/(^|\s)(https?:\/\/[^\s]+?)(?=[.,;]?(?:\s|$))/g, '$1<a href="$2" rel="noopener">$2</a>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s).,;:]|$)/g, '$1<em>$2</em>');

const cells = (row) => row.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
const numeric = (s) => /^-?[\d,.]+%?$/.test(s);

function table(lines) {
  const head = cells(lines[0]);
  const rows = lines.slice(2).map(cells);
  const num = head.map((_, i) => rows.every((r) => numeric(r[i] ?? '')));
  return `<div class="table-wrap"><table>
<thead><tr>${head.map((h, i) => `<th${num[i] ? ' class="num"' : ''} scope="col">${inline(h)}</th>`).join('')}</tr></thead>
<tbody>
${rows.map((r) => `<tr>${r.map((c, i) => i === 0 ? `<th scope="row">${inline(c)}</th>` : `<td${num[i] ? ' class="num"' : ''}>${inline(c)}</td>`).join('')}</tr>`).join('\n')}
</tbody></table></div>`;
}

const fmt = (v, d) => v.toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });

function chart(block, n) {
  const lines = block.split('\n').slice(1, -1);
  const meta = {};
  const rows = [];
  let data = false;
  for (const line of lines) {
    if (!data) {
      if (/^data:\s*$/i.test(line)) { data = true; continue; }
      const m = line.match(/^([a-z]+):\s*(.*)$/i);
      if (m) (meta[m[1].toLowerCase()] ??= []).push(m[2].trim());
      continue;
    }
    if (!line.trim()) continue;
    const parts = line.split('|').map((s) => s.trim());
    rows.push({ label: parts[0].replace(/^\*\s*/, ''), hi: parts[0].startsWith('*'), v: parts.slice(1).map((x) => Number(x.replace(/,/g, ''))) });
  }
  const d = Number(meta.decimals?.[0] ?? 0);
  const unit = meta.unit?.[0] ?? '';
  const pct = unit.startsWith('%');
  const pair = rows[0].v.length === 2;
  const series = (meta.series?.[0] ?? '').split('|').map((s) => s.trim()).filter(Boolean);
  const max = Math.max(...rows.flatMap((r) => r.v)) || 1;
  const show = (v) => `${fmt(v, d)}${pct ? '%' : ''}`;
  // Two drawings of the same rows: a wide one, and a narrow one for phones so the words stay readable.
  const draw = (W, R, cls) => {
  const L = 0, barH = 18, gap = pair ? 4 : 0, labelH = 22, rowGap = 14;
  const rowH = labelH + barH + (pair ? gap + barH : 0) + rowGap;
  const H = rows.length * rowH + (pair ? 30 : 0);
  const x = (v) => (v / max) * (W - L - R);
  let y = pair ? 30 : 0;
  const legend = pair ? `<g class="legend"><rect x="0" y="4" width="14" height="14" class="bar-a"/><text x="20" y="16">${esc(series[0] ?? 'A')}</text><rect x="${W / 2}" y="4" width="14" height="14" class="bar-b"/><text x="${W / 2 + 20}" y="16">${esc(series[1] ?? 'B')}</text></g>` : '';
  const body = rows.map((r) => {
    const top = y; y += rowH;
    const bars = r.v.map((v, i) => {
      const by = top + labelH + i * (barH + gap);
      const w = Math.max(x(v), 2);
      const cls = pair ? (i === 0 ? 'bar-a' : 'bar-b') : (r.hi ? 'bar-hi' : 'bar');
      return `<rect x="${L}" y="${by}" width="${w.toFixed(1)}" height="${barH}" class="${cls}"><title>${esc(r.label)}${pair ? `, ${esc(series[i] ?? '')}` : ''}: ${show(v)}</title></rect><text x="${(L + w + 8).toFixed(1)}" y="${by + 14}" class="val">${show(v)}</text>`;
    }).join('');
    return `<g><text x="${L}" y="${top + 15}" class="lbl${r.hi ? ' hi' : ''}">${esc(r.label)}</text>${bars}</g>`;
  }).join('\n');
  return `<svg class="${cls}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(meta.title?.[0] ?? '')}">${legend}\n${body}\n</svg>`;
  };
  const sources = (meta.source ?? []).map((s) => { const [name, url] = s.split('|').map((t) => t.trim()); return url ? `<a href="${esc(url)}" rel="noopener">${esc(name)}</a>` : esc(name); });
  const head = pair ? `<th scope="col">${esc(series[0] ?? 'A')}</th><th scope="col">${esc(series[1] ?? 'B')}</th>` : `<th scope="col">${esc(unit)}</th>`;
  return `<figure class="chart" id="figure-${n}">
<figcaption><span class="fig-n">Figure ${n}</span><strong>${esc(meta.title?.[0] ?? '')}</strong>${meta.subtitle ? `<span class="sub">${esc(meta.subtitle[0])}</span>` : ''}</figcaption>
${draw(760, 90, 'wide')}
${draw(360, 64, 'narrow')}
<details><summary>The numbers</summary><div class="table-wrap"><table><thead><tr><th scope="col"></th>${head}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${esc(r.label)}</th>${r.v.map((v) => `<td class="num">${show(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>
<p class="fig-source">Unit: ${esc(unit)}. Source: ${sources.join('; ')}.${meta.note ? ` ${esc(meta.note.join(' '))}` : ''}</p>
</figure>`;
}

const KIND = { case: 'Wrongly flagged', test: 'Test of the tools', response: 'Step taken afterwards' };
/** A ```timeline fence: one entry a line, "date | kind | tool | who | what | outcome | source | url", newest first in the source.
 *  Drawn as a horizontal track, oldest on the left, so it reads in time order. */
function timeline(block) {
  const rows = block.split('\n').slice(1, -1).filter((l) => l.trim()).map((l) => {
    const [date, kind, tool, who, what, outcome, source, url] = l.split('|').map((c) => (c ?? '').trim());
    return { date, kind: KIND[kind] ? kind : 'case', tool, who, what, outcome, source, url, year: date.slice(-4) };
  }).reverse();
  const counts = Object.keys(KIND).map((k) => [k, rows.filter((r) => r.kind === k).length]);
  const legend = `<ul class="tl-key">${counts.map(([k, n]) => `<li class="tl-${k}"><span class="tl-dot" aria-hidden="true"></span>${KIND[k]} <b>${n}</b></li>`).join('')}</ul>`;
  const entry = (r, i) => `<li class="tl-item tl-${r.kind}${i === 0 || rows[i - 1].year !== r.year ? ' tl-first' : ''}">
<p class="tl-yr" aria-hidden="true">${r.year}</p>
<span class="tl-dot" aria-hidden="true"></span>
<div class="tl-card">
<p class="tl-when"><time>${esc(r.date)}</time> <span class="tl-tool">${esc(r.tool)}</span></p>
<p class="tl-kind">${KIND[r.kind]}</p>
<h3 class="tl-who">${inline(r.who)}</h3>
<p>${inline(r.what)}</p>
${r.outcome ? `<p class="tl-out"><span>Outcome</span> ${inline(r.outcome)}</p>` : ''}
<p class="tl-src"><a href="${esc(r.url)}" rel="noopener">${esc(r.source)}</a></p>
</div>
</li>`;
  return `<div class="timeline">
${legend}
<ol class="tl-track" tabindex="0" aria-label="Timeline, ${rows[0].year} to ${rows.at(-1).year}, oldest first">${rows.map(entry).join('\n')}</ol>
</div>`;
}

/** A ```compare fence: crossfades two screenshots and marks what changed.
 *  "Before | src | alt" and "After | src | alt" (the first is shown first); "size: W H" (the images' pixel size);
 *  "mark: Before | 1 | x,y,w,h x,y,w,h" boxes in image pixels, numbered; "key: 1 | text" explains a number;
 *  "link: label | url" links under the figure; "caption: text". */
function compare(block) {
  const lines = block.split('\n').slice(1, -1);
  const field = (k) => lines.filter((l) => l.startsWith(`${k}:`)).map((l) => l.slice(k.length + 1).split('|').map((c) => c.trim()));
  const shots = lines.filter((l) => !/^(size|mark|key|link|caption):/.test(l)).map((l) => l.split('|').map((c) => c.trim()));
  const [w, h] = (field('size')[0]?.[0] ?? '1280 640').split(/\s+/).map(Number);
  const caption = field('caption')[0]?.join('|') ?? '';
  const marks = field('mark');
  const keys = field('key');
  const links = field('link');
  const overlay = (name) => {
    const ms = marks.filter((m) => m[0] === name);
    if (!ms.length) return '';
    return `<svg class="xf-marks" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${ms.map(([, n, boxes]) => {
      const rs = boxes.split(/\s+/).map((b) => b.split(',').map(Number));
      const first = rs.reduce((a, r) => (r[0] < a[0] ? r : a));
      return `<g class="xf-mark">${rs.map(([x, y, bw, bh]) => `<rect x="${x - 3}" y="${y - 3}" width="${bw + 6}" height="${bh + 6}" rx="4"/>`).join('')}<circle cx="${first[0] - 28}" cy="${first[1] + 12}" r="19"/><text x="${first[0] - 28}" y="${first[1] + 20}" text-anchor="middle">${esc(n)}</text></g>`;
    }).join('')}</svg>`;
  };
  const [a, b] = shots;
  return `<figure class="xf-fig">
<div class="xf" tabindex="0" role="group" aria-label="${esc(a[0])} and ${esc(b[0])}">
<div class="s sa"><img src="${esc(a[1])}" alt="${esc(a[0])}: ${esc(a[2])}">${overlay(a[0])}</div>
<div class="s sb"><img src="${esc(b[1])}" alt="${esc(b[0])}: ${esc(b[2])}">${overlay(b[0])}</div>
<div class="xf-tags" aria-hidden="true"><span class="xt ca">${esc(a[0])}</span><span class="xt cb">${esc(b[0])}</span></div>
</div>
${keys.length ? `<ol class="xf-key">${keys.map(([n, t]) => `<li><span class="xf-n" aria-hidden="true">${esc(n)}</span><span>${inline(t)}</span></li>`).join('')}</ol>` : ''}
${links.length ? `<p class="xf-links">${links.map(([t, u]) => `<a href="${esc(u)}" rel="noopener">${esc(t)}</a>`).join('')}</p>` : ''}
${caption ? `<figcaption>${inline(caption)}</figcaption>` : ''}
</figure>`;
}

/** Render an essay: returns its title, standfirst, byline, the meta line and the body HTML. */
export function renderEssay(md) {
  const [top, ...rest] = md.split(/\n---\n/);
  const topLines = top.trim().split('\n').filter(Boolean);
  const [title, standfirst = ''] = topLines[0].replace(/^#\s+/, '').split(' | ');
  const byline = topLines[1] ?? '';
  const meta = topLines.slice(2).join(' ');
  const blocks = rest.join('\n---\n').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  let figures = 0;
  const toc = [];
  const html = blocks.map((b) => {
    if (b.startsWith('{{nodata}}')) b = b.slice(10).trim();
    if (b.startsWith('```chart')) return chart(b, ++figures);
    if (b.startsWith('```timeline')) return timeline(b);
    if (b.startsWith('```compare')) return compare(b);
    const h = b.match(/^(#{2,3})\s+(.*)$/);
    if (h) {
      const id = h[2].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (h[1] === '##') toc.push([id, h[2]]);
      return `<h${h[1].length} id="${id}">${inline(h[2])}</h${h[1].length}>`;
    }
    const lines = b.split('\n');
    if (lines.length > 1 && /^\|[\s:|-]+\|$/.test(lines[1].trim())) return table(lines);
    if (/^!\[/.test(b)) { const m = b.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/); return `<figure class="shot"><img src="${esc(m[2])}" alt="${esc(m[1])}" loading="lazy"><figcaption>${esc(m[1])}</figcaption></figure>`; }
    if (lines.every((l) => /^- /.test(l))) return `<ul>${lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
    if (lines.every((l) => /^\d+\. /.test(l))) return `<ol>${lines.map((l) => `<li>${inline(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
    if (/^- /.test(lines[1] ?? '') && lines.slice(1).every((l) => /^- /.test(l))) return `<p>${inline(lines[0])}</p><ul>${lines.slice(1).map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
    return `<p>${inline(lines.join(' '))}</p>`;
  }).join('\n');
  return { title, standfirst, byline, meta: inline(meta.replace(/^\*|\*$/g, '')), html, toc };
}
