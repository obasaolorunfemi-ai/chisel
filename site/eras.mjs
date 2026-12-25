// The artwork for each period on the word card and the words page, drawn by code so it stays sharp and small. Written to site/public/eras/.
// Each period has a "back" (it moves) and a "frame" (it stays), both 620 by 840, and some have a "tile" for the page behind the cards.
const W = 620, H = 840;
const f = (n) => Number(n.toFixed(1));
const svg = (body, w = W, h = H, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" ${extra}>${body}</svg>\n`;
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const P = (r, a, cx, cy) => `${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}`;
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');

// 1. Before 1150: a plaited border and red dots, after the Lindisfarne Gospels.
function plait(len, amp, step, colours, id) {
  // Two or three strands on sine waves. Each half wave is drawn over or under its neighbour in turn.
  const n = Math.round(len / step), out = [];
  const seg = (k, i) => { const x0 = i * (len / n), x1 = (i + 1) * (len / n), s = (i + k) % 2 ? 1 : -1, m = (x0 + x1) / 2; return `M${f(x0)} ${f(-s * amp)}C${f(m)} ${f(-s * amp)} ${f(m)} ${f(s * amp)} ${f(x1)} ${f(s * amp)}`; };
  for (let i = 0; i < n; i++) for (const k of i % 2 ? [0, 1] : [1, 0]) {
    out.push(`<path d="${seg(k, i)}" stroke="#1d1a16" stroke-width="17"/><path d="${seg(k, i)}" stroke="${colours[k]}" stroke-width="11"/><path d="${seg(k, i)}" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/>`);
  }
  return `<g id="${id}" fill="none" stroke-linecap="butt">${out.join('')}</g>`;
}
const corner = (x, y) => `<g transform="translate(${x} ${y})"><rect x="-34" y="-34" width="68" height="68" fill="#1d1a16"/><rect x="-29" y="-29" width="58" height="58" fill="#e3b341"/><circle r="23" fill="#1d1a16"/><g fill="none" stroke-width="6">${range(3, (i) => `<path d="M0 0C${P(9, i * 2.094, 0, 0)} ${P(20, i * 2.094 + 0.5, 0, 0)} ${P(17, i * 2.094 + 1.5, 0, 0)}" stroke="${['#e9dfc4', '#3f9c79', '#d5492f'][i]}"/>`)}</g></g>`;
const old = {
  back: svg(`<rect width="${W}" height="${H}" fill="#efe2c2"/>${range(34, (i) => `<g fill="#c9402a" fill-opacity=".55">${range(24, (j) => `<circle cx="${92 + j * 19 + (i % 2) * 9.5}" cy="${98 + i * 19.5}" r="1.9"/>`)}</g>`)}`),
  frame: svg(`<defs>${plait(552, 11, 34.5, ['#2f8f6d', '#d5492f'], 'h')}${plait(772, 11, 35.1, ['#e3b341', '#2f6f8f'], 'v')}</defs>
<path d="M8 8H612V832H8ZM60 60V780H560V60Z" fill="#1d1a16" fill-rule="evenodd"/><path d="M12 12H608V828H12ZM56 56V784H564V56Z" fill="#f3e8cc" fill-rule="evenodd"/>
<use href="#h" transform="translate(34 34)"/><use href="#h" transform="translate(34 806)"/><use href="#v" transform="translate(34 34) rotate(90)"/><use href="#v" transform="translate(586 34) rotate(90)"/>
${corner(38, 38)}${corner(582, 38)}${corner(38, 802)}${corner(582, 802)}`),
};

// 2. 1150 to 1499: a patterned gold ground and an ivy leaf border, after French and English prayer books.
const leaf = (x, y, a, c, s = 1) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)}) scale(${s})"><path d="M0 0C3-7 10-9 14-5 13-11 19-13 23-8 22-3 27 0 32 0 27 0 22 3 23 8 19 13 13 11 14 5 10 9 3 7 0 0Z" fill="${c}" stroke="#1c1712" stroke-width="1.2"/></g>`;
function ivy(len, cs) {
  let d = 'M0 0', bits = ''; const n = Math.round(len / 46);
  for (let i = 0; i < n; i++) {
    const x0 = i * len / n, x1 = (i + 1) * len / n, s = i % 2 ? 1 : -1, m = (x0 + x1) / 2;
    d += `Q${f(m)} ${s * 17} ${f(x1)} 0`;
    bits += `<path d="M${f(m)} ${s * 8.5}q9 ${-s * 3} 12 ${-s * 15}" fill="none" stroke="#1c1712" stroke-width="1.6"/>` + leaf(m + 12, -s * 5, -s * 50, cs[i % cs.length], 0.72) + `<circle cx="${f(m - 6)}" cy="${-s * 13}" r="4.6" fill="#e7b437" stroke="#1c1712" stroke-width="1.2"/>`;
  }
  return `<path d="${d}" fill="none" stroke="#1c1712" stroke-width="3.4"/><path d="${d}" fill="none" stroke="#3f7d4b" stroke-width="1.7"/>${bits}`;
}
const gothicBack = (ground, line, spot) => svg(`<defs><pattern id="d" width="52" height="52" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="52" height="52" fill="${ground}"/><path d="M0 0H52M0 0V52" stroke="${line}" stroke-width="2.4"/><g fill="${spot}"><circle cx="26" cy="19" r="5.4"/><circle cx="26" cy="33" r="5.4"/><circle cx="19" cy="26" r="5.4"/><circle cx="33" cy="26" r="5.4"/></g><circle cx="26" cy="26" r="3" fill="${ground}"/><circle r="4" fill="${line}"/><circle cx="52" r="4" fill="${line}"/><circle cy="52" r="4" fill="${line}"/><circle cx="52" cy="52" r="4" fill="${line}"/></pattern><radialGradient id="g" cy=".56"><stop offset="0" stop-color="${ground}"/><stop offset=".55" stop-color="${ground}" stop-opacity=".93"/><stop offset="1" stop-color="${ground}" stop-opacity=".2"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#d)"/><rect width="${W}" height="${H}" fill="url(#g)"/>`);
const gothicFrame = svg(`<path d="M0 0H620V840H0ZM62 62V778H558V62Z" fill="#f6ecd3" fill-rule="evenodd"/>
<g><g transform="translate(30 32)">${ivy(560, ['#2b4fa0', '#c23b28'])}</g><g transform="translate(30 808)">${ivy(560, ['#c23b28', '#2b4fa0'])}</g><g transform="translate(32 32) rotate(90)">${ivy(776, ['#2b4fa0', '#c23b28', '#3f7d4b'])}</g><g transform="translate(588 32) rotate(90)">${ivy(776, ['#c23b28', '#3f7d4b', '#2b4fa0'])}</g></g>
<path d="M57 57H563V783H57Z" fill="none" stroke="#1c1712" stroke-width="12"/><path d="M57 57H563V783H57Z" fill="none" stroke="#e7b437" stroke-width="8"/><path d="M57 57H563V783H57Z" fill="none" stroke="#fff3bd" stroke-width="2"/>`);

// 3. The 1500s: a black woodcut border with white leaves, as printers used on title pages.
const sprig = (x, y, r, k = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><path d="M-30 0C-20-14-8-14 0 0 8 14 20 14 30 0" fill="none" stroke="#f3e9d3" stroke-width="3.4"/><path d="M-14-9C-20-24-6-28-2-18 2-28 14-24 8-10 2-6-6-5-14-9ZM14 9C20 24 6 28 2 18-2 28-14 24-8 10-2 6 6 5 14 9Z" fill="#f3e9d3"/><path d="M-6-20v8M6 20v-8" stroke="#171310" stroke-width="2"/><circle cx="-30" cy="0" r="5" fill="#f3e9d3"/><circle cx="-30" cy="0" r="2" fill="#171310"/></g>`;
const wood = {
  back: svg(`<rect width="${W}" height="${H}" fill="#f3e9d3"/><g stroke="#171310" stroke-opacity=".10">${range(120, (i) => `<path d="M0 ${i * 7.1}q155 ${f((rnd() - 0.5) * 6)} 310 0t310 0" fill="none" stroke-width="${f(0.6 + rnd() * 1.3)}"/>`)}</g>`),
  frame: svg(`<path d="M10 10H610V830H10ZM74 74V766H546V74Z" fill="#171310" fill-rule="evenodd"/><path d="M17 17H603V823H17Z" fill="none" stroke="#f3e9d3" stroke-width="2"/><path d="M67 67H553V773H67Z" fill="none" stroke="#f3e9d3" stroke-width="2"/>
${range(7, (i) => sprig(106 + i * 68, 42, 0) + sprig(106 + i * 68, 798, 180))}${range(10, (i) => sprig(42, 112 + i * 68.4, 90) + sprig(578, 112 + i * 68.4, -90))}
${[[42, 42], [578, 42], [42, 798], [578, 798]].map(([x, y]) => `<g transform="translate(${x} ${y})"><rect x="-22" y="-22" width="44" height="44" fill="#b3301c"/>${range(8, (i) => `<path d="M0 0L${P(18, i * 0.785 - 0.2, 0, 0)} ${P(20, i * 0.785, 0, 0)} ${P(18, i * 0.785 + 0.2, 0, 0)}Z" fill="#f3e9d3"/>`)}<circle r="4.5" fill="#b3301c"/></g>`).join('')}`),
};

// 4. The 1600s: an engraved chart of the heavens. It turns.
const star = (x, y, r, n = 8) => `<path d="M${range(n * 2, (i) => `${i ? 'L' : ''}${P(i % 2 ? r * 0.36 : r, i * Math.PI / n - Math.PI / 2, x, y)}`)}Z"/>`;
const heavens = {
  back: svg(`<g transform="translate(600 600)" fill="none" stroke="#e8cf97">
${[570, 556, 470, 462, 360, 352, 250, 160].map((r, i) => `<circle r="${r}" stroke-width="${i % 2 ? 0.9 : 2}" stroke-opacity=".6"/>`).join('')}
<g stroke-opacity=".5">${range(180, (i) => `<path d="M${P(556, i * 0.0349, 0, 0)}L${P(i % 5 ? 562 : 570, i * 0.0349, 0, 0)}"/>`)}${range(12, (i) => `<path d="M${P(160, i * 0.5236, 0, 0)}L${P(462, i * 0.5236, 0, 0)}" stroke-width="1"/>`)}</g>
<g transform="translate(110 -30)" stroke-opacity=".4"><circle r="300"/><circle r="294"/></g>
<g fill="#e8cf97" stroke="none">${range(90, () => { const a = rnd() * 6.283, r = 175 + rnd() * 370; return star(f(r * Math.cos(a)), f(r * Math.sin(a)), f(2.5 + rnd() * rnd() * 11), rnd() > 0.5 ? 6 : 4); })}</g>
<g stroke-opacity=".75" stroke-width="1.2">${range(9, () => { let a = rnd() * 6.283, r = 230 + rnd() * 200, d = `M${P(r, a, 0, 0)}`, s = ''; for (let i = 0; i < 4; i++) { a += 0.1 + rnd() * 0.16; r += (rnd() - 0.5) * 90; d += `L${P(r, a, 0, 0)}`; s += `<circle cx="${f(r * Math.cos(a))}" cy="${f(r * Math.sin(a))}" r="3.4" fill="#e8cf97"/>`; } return `<path d="${d}"/>${s}`; })}</g>
${range(32, (i) => { const a = i * 0.19635; return i % 2 ? `<path d="M${P(66, a - 0.05, 0, 0)}Q${P(95, a + 0.11, 0, 0)} ${P(118, a - 0.05, 0, 0)}Q${P(100, a + 0.02, 0, 0)} ${P(66, a + 0.09, 0, 0)}" fill="#e8cf97" stroke="none"/>` : `<path d="M${P(66, a - 0.08, 0, 0)}L${P(142, a, 0, 0)}L${P(66, a + 0.08, 0, 0)}Z" fill="#e8cf97" stroke="none"/>`; })}
<circle r="60" fill="#241b2b" stroke-width="2.5"/><g stroke-width="2.4"><path d="M-26-12q9-8 18 0M8-12q9-8 18 0M0-8c-3 12-8 16 0 18M-15 24q15 11 30 0"/><circle cx="-17" cy="-6" r="3" fill="#e8cf97"/><circle cx="17" cy="-6" r="3" fill="#e8cf97"/></g></g>`, 1200, 1200),
  frame: svg(`<g fill="none" stroke="#e8cf97"><path d="M20 20H600V820H20Z" stroke-width="3"/><path d="M30 30H590V810H30Z"/></g><g fill="#e8cf97">${[[52, 52], [568, 52], [52, 788], [568, 788]].map(([x, y]) => star(x, y, 17, 8)).join('')}</g>`),
};

// 5. The 1700s: white relief on blue stone, after Wedgwood jasperware.
function swag(x, y, w, drop) {
  let s = '';
  for (let i = 0; i <= 22; i++) { const t = i / 22, px = x + t * w, py = y + drop * 4 * t * (1 - t), k = 5 + 9 * Math.sin(Math.PI * t), a = Math.atan2(drop * 4 * (1 - 2 * t), w); s += `<ellipse cx="${f(px + k * 0.7 * Math.sin(a))}" cy="${f(py - k * 0.7 * Math.cos(a))}" rx="${f(k * 0.95)}" ry="${f(k * 0.5)}" transform="rotate(${f(a * 57.3 + 38)} ${f(px)} ${f(py)})"/><ellipse cx="${f(px)}" cy="${f(py + k * 0.5)}" rx="${f(k * 0.95)}" ry="${f(k * 0.5)}" transform="rotate(${f(a * 57.3 - 38)} ${f(px)} ${f(py)})"/>`; if (i % 4 === 2) s += `<circle cx="${f(px)}" cy="${f(py)}" r="${f(k * 0.62)}" stroke="#6f97bb" stroke-width="1.4"/>`; }
  return s;
}
const rosette = (x, y, r) => `<g transform="translate(${x} ${y})">${range(8, (i) => `<ellipse cx="${f(r * 0.6)}" rx="${f(r * 0.42)}" ry="${f(r * 0.24)}" transform="rotate(${i * 45})"/>`)}<circle r="${f(r * 0.26)}" stroke="#6f97bb" stroke-width="1.5"/></g>`;
const palm = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${[-60, -36, -14, 14, 36, 60].map((a) => `<path d="M0 0C-6-12-6-24 0-32 6-24 6-12 0 0Z" transform="rotate(${a})"/>`).join('')}<path d="M0 0C-7-14-7-28 0-38 7-28 7-14 0 0Z"/><circle r="4"/></g>`;
const jasper = {
  back: svg(`<defs><radialGradient id="g" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#8fb3d1"/><stop offset="1" stop-color="#54799d"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/>`),
  frame: svg(`<filter id="r" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dy="2" stdDeviation="1.2" flood-color="#2d4a66" flood-opacity=".7"/></filter><g fill="#f7f8f4" filter="url(#r)"><path d="M16 16H604V824H16ZM22 22V818H598V22ZM58 58H562V782H58ZM62 62V778H558V62Z" fill-rule="evenodd"/>${range(14, (i) => palm(60 + i * 38.5, 52, 0.72) + palm(60 + i * 38.5, 814, 0.72))}${range(19, (i) => `<circle cx="40" cy="${84 + i * 37.4}" r="5"/><circle cx="580" cy="${84 + i * 37.4}" r="5"/><ellipse cx="40" cy="${102 + i * 37.4}" rx="3" ry="9"/><ellipse cx="580" cy="${102 + i * 37.4}" rx="3" ry="9"/>`)}
${swag(96, 100, 214, 62)}${swag(310, 100, 214, 62)}${rosette(96, 98, 24)}${rosette(310, 98, 28)}${rosette(524, 98, 24)}${range(5, (i) => `<ellipse cx="96" cy="${134 + i * 17}" rx="${11 - i * 1.6}" ry="7"/><ellipse cx="524" cy="${134 + i * 17}" rx="${11 - i * 1.6}" ry="7"/>`)}</g>`),
};

// 6. The 1800s: a theatre playbill, with rays that turn behind the type.
const curl = (x, y, sx, sy) => `<g transform="translate(${x} ${y}) scale(${sx} ${sy})" fill="none" stroke="#1b1512" stroke-width="4.4" stroke-linecap="round"><path d="M0 92C0 40 40 0 92 0M8 96C10 54 54 10 96 8" stroke-width="2"/><path d="M14 74C14 40 44 14 74 14M74 14c22 0 26 28 8 30-13 1-16-17-4-18M14 74c0 22 28 26 30 8 1-13-17-16-18-4M34 34c14 2 24 12 26 26"/><circle cx="31" cy="31" r="5.5" fill="#b8261a" stroke="none"/></g>`;
const playbill = {
  back: svg(`<g transform="translate(600 600)" fill="#e4b04f" fill-opacity=".5">${range(28, (i) => `<path d="M0 0L${P(860, i * 0.2244, 0, 0)} ${P(860, i * 0.2244 + 0.1122, 0, 0)}Z"/>`)}</g>`, 1200, 1200),
  frame: svg(`<g fill="none" stroke="#1b1512"><path d="M16 16H604V824H16Z" stroke-width="9"/><path d="M28 28H592V812H28Z" stroke-width="2"/></g>${curl(38, 38, 1, 1)}${curl(582, 38, -1, 1)}${curl(38, 802, 1, -1)}${curl(582, 802, -1, -1)}
<g transform="translate(310 74)"><path d="M-150-24H150L132 0 150 24H-150L-132 0Z" fill="#b8261a"/><g fill="#f3dba6">${[-96, -48, 0, 48, 96].map((x) => star(x, 0, x ? 11 : 16, 5)).join('')}</g></g>
<g fill="#1b1512">${range(17, (i) => `<path d="M${118 + i * 24} 128l7 7-7 7-7-7Z"/>`)}</g><path d="M106 122H514M106 148H514" stroke="#1b1512" stroke-width="2.5"/>`),
};

// 7. 1900 to 1949: a gold fan on black, after the skyscrapers of the 1920s and 1930s.
const fan = (x, y, r, n) => `<g transform="translate(${x} ${y})">${range(4, (k) => `<path d="M${-r * (1 - k * 0.22)} 0A${r * (1 - k * 0.22)} ${r * (1 - k * 0.22)} 0 0 1 ${r * (1 - k * 0.22)} 0" stroke-width="${k ? 1.6 : 3.4}"/>`)}${range(n + 1, (i) => `<path d="M${P(r * 0.34, Math.PI + i * Math.PI / n, 0, 0)}L${P(r, Math.PI + i * Math.PI / n, 0, 0)}" stroke-width="${i % 2 ? 1.2 : 2.6}"/>`)}</g>`;
const deco = {
  back: svg(`<rect width="${W}" height="${H}" fill="#11110f"/><g fill="none" stroke="#d9b45b" stroke-opacity=".20" stroke-width="1.3">${range(12, (r) => range(7, (c) => [44, 33, 22, 11].map((k) => `<circle cx="${c * 104 + (r % 2) * 52}" cy="${r * 76 + 30}" r="${k * 1.18}"/>`).join('')))}</g>`),
  frame: svg(`<g fill="none" stroke="#dfbb63">${fan(310, 214, 208, 24)}<path d="M18 60V18H60M560 18H602V60M602 780V822H560M60 822H18V780" stroke-width="5"/><path d="M30 78V30H78M542 30H590V78M590 762V810H542M78 810H30V762M18 78V762M602 78V762M78 18H542M78 822H542" stroke-width="1.8"/></g><path d="M62 214H558" stroke="#dfbb63" stroke-width="5"/><path d="M62 224H558" stroke="#dfbb63" stroke-width="1.5"/>`),
};

// 8. 1950 to 1979: warm rings.
const rings = {
  back: svg(`<g transform="translate(600 600)">${[['#5a2413', 840], ['#8f2f16', 560], ['#c8451b', 490], ['#ee7a1f', 420], ['#f6ac2e', 350], ['#f8dfa0', 280], ['#5f7d3b', 210], ['#24493c', 150], ['#f6ac2e', 90]].map(([c, r]) => `<circle r="${r}" fill="${c}"/>`).join('')}</g>`, 1200, 1200),
  frame: svg(''),
};

// 9. The 1980s: a striped sun over a moving grid.
const arcade = {
  back: svg(`<g fill="none" stroke="#ff4fd0" stroke-width="3">${range(17, (i) => `<path d="M310 0L${-1090 + i * 175} 420"/>`)}</g>`, 620, 420),
  frame: svg(`<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#ffe14d"/><stop offset=".55" stop-color="#ff7a3d"/><stop offset="1" stop-color="#ff2f92"/></linearGradient><clipPath id="c">${range(12, (i) => `<rect x="90" y="${70 + i * 30}" width="440" height="${30 - i * 1.9}"/>`)}</clipPath></defs><g fill="#fff">${range(46, () => `<rect x="${f(20 + rnd() * 580)}" y="${f(16 + rnd() * 330)}" width="4" height="4" fill-opacity="${f(0.4 + rnd() * 0.6)}"/>`)}</g><circle cx="310" cy="256" r="172" fill="url(#s)" clip-path="url(#c)"/><path d="M0 430H620" stroke="#4df3ff" stroke-width="5"/>`),
};

// 10. The 1990s: brush strokes in teal and purple, after the paper cups of 1992.
const cup = {
  back: svg(`<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#13b5b8" stroke-width="74" stroke-opacity=".92"><path d="M-60 210L300 120 60 330 690 150"/><path d="M-60 640L420 520 120 760 700 610"/></g><g stroke="#fff" stroke-width="5" stroke-opacity=".7">${range(9, (i) => `<path d="M-60 ${180 + i * 8}L300 ${90 + i * 8} 60 ${300 + i * 8} 690 ${120 + i * 8}M-60 ${610 + i * 8}L420 ${490 + i * 8} 120 ${730 + i * 8} 700 ${580 + i * 8}" stroke-dasharray="${f(60 + rnd() * 160)} ${f(90 + rnd() * 240)}"/>`)}</g></g>`),
  frame: svg(`<g fill="none" stroke="#6b2fa0" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"><path d="M40 250L150 160 130 262 250 150 236 250 360 130 340 236 470 116 452 214 590 104"/><path d="M60 700L170 610 150 712 270 600 256 700 380 580 360 686 490 566 472 664 600 560" stroke-opacity=".9"/></g>`),
};

export const ERA_ART = {
  'old-back': old.back, 'old-frame': old.frame,
  'gothic-blue-back': gothicBack('#1f3f8f', '#e2b13c', '#c9d5f2'), 'gothic-red-back': gothicBack('#a52c1e', '#e8b93f', '#f3c9a8'), 'gothic-green-back': gothicBack('#1f5a43', '#e2b13c', '#bfe0c4'), 'gothic-frame': gothicFrame,
  'wood-back': wood.back, 'wood-frame': wood.frame, 'heavens-back': heavens.back, 'heavens-frame': heavens.frame, 'jasper-back': jasper.back, 'jasper-frame': jasper.frame,
  'playbill-back': playbill.back, 'playbill-frame': playbill.frame, 'deco-back': deco.back, 'deco-frame': deco.frame, 'rings-back': rings.back, 'arcade-back': arcade.back, 'arcade-frame': arcade.frame, 'cup-back': cup.back, 'cup-frame': cup.frame,
};
