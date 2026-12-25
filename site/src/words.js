// The 44 words on the home page card, with the first known use of each in the part of speech that gets flagged, read on
// merriam-webster.com on 25 December 2026. A century such as "15th century" is shown as 1400s. The part after a colon is the
// dictionary entry when it differs. Used when the site is built, and in the browser by home.js.
const DATED = 'delve=before 1100,tapestry=1400s,testament=1300s,intricate=1400s,interplay=1862,meticulous=1827,garner=1400s,bolster=1508,underscore=1770,vibrant=1616,pivotal=1838,boasts=1300s:boast,emphasizing=1793:emphasize,enduring=1400s,crucial=1706,valuable=1576,landscape=1598,align with=1693:align,enhance=1300s,foster=1400s,highlighting=1881:highlight,showcase=1939,additionally=1646,robust=1400s,deep dive=1986,seamless=1400s,cutting edge=1804,game changer=1993,multifaceted=1870,nuanced=1881,paradigm=1400s,transformative=1668,leveraging=1971:leverage,synergy=1632,holistic=1926,streamline=1913,elucidate=1568,cornerstone=1200s,reimagine=1825,empower=1648,harness=1300s,realm=1200s,poised=1626,myriad=1555';
export const WORDS = DATED.split(',').map((row) => {
  const [word, rest] = row.split('=');
  const [year, entry] = rest.split(':');
  return { word, year, url: `https://www.merriam-webster.com/dictionary/${encodeURIComponent(entry || word)}` };
});
// Width of each word in Newsreader, in hundredths of the type size, so every word fills the card. Two word phrases take two lines.
const WIDE = { delve: 223, tapestry: 345, testament: 419, intricate: 347, interplay: 374, meticulous: 459, garner: 271, bolster: 288, underscore: 468, vibrant: 307, pivotal: 291, boasts: 268, emphasizing: 528, enduring: 380, crucial: 277, valuable: 351, landscape: 419, align: 201, with: 190, enhance: 353, foster: 238, highlighting: 499, showcase: 397, additionally: 501, robust: 270, deep: 206, dive: 178, seamless: 366, cutting: 294, edge: 195, game: 226, changer: 334, multifaceted: 525, nuanced: 362, paradigm: 401, transformative: 621, leveraging: 426, synergy: 330, holistic: 299, streamline: 438, elucidate: 377, cornerstone: 501, reimagine: 414, empower: 396, harness: 321, realm: 238, poised: 277, myriad: 301 };
/** Type size for a word on the card, in cqw. */
export const sizeOf = (word) => Math.min(word.includes(' ') ? 15.5 : 19, 53.5 / (Math.max(...word.split(' ').map((w) => WIDE[w])) / 100)).toFixed(2);
