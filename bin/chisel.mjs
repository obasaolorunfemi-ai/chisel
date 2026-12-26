#!/usr/bin/env node
// The command line.
//   chisel lint FILE [FILE ...] [--format plain|markdown] [--profile FILE.json] [--variety NAME] [--as-of YYYY-MM] [--include retired,candidate] [--json] [--fix]
//   chisel dashes FILE [FILE ...] [--format plain|markdown] [--fix] [--json]    find every em dash, and take them out with --fix
//   chisel pack                    which rulepack is in use, how old it is, and what it was built from
//   chisel update                  fetch the newest rules now
// The rules update themselves: at most once a day the newest pack is fetched and kept in ~/.cache/chisel. Your text is never sent.
// Exit code: 0 no unambiguous or strong signs, 1 signs found, 2 could not run.
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { createRequire } from 'node:module';
import { lint, applyFixes, DEFAULT_PACK, packInfo, loadStored, refreshPack, OFFICIAL_PACK_URL, NO_LONG_DASHES, mergeProfiles, learnFrom, findEmDashes, removeEmDashes } from '../dist/index.js';
import { fileStorage } from '../dist/node.js';

const pkg = createRequire(import.meta.url)('../package.json');
const HELP = `chisel ${pkg.version}: a plain writing linter for AI assisted text

  chisel lint FILE... [--format plain|markdown] [--profile FILE] [--variety NAME] [--own FILE] [--no-long-dashes] [--as-of YYYY-MM] [--include STATUS,...] [--offline] [--fix] [--json]
  chisel dashes FILE... [--format plain|markdown] [--fix] [--json]
  chisel pack
  chisel update

  --format     markdown (default) allows Markdown marks; plain flags them
  --variety    the kind of English the text is in, such as nigerian (see chisel pack). Its ordinary words stay marked but never count towards a strong mark
  --own        something the same person wrote before, at least 150 words. Words and habits found in it never count towards a strong mark. It is read on this machine and not kept
  --profile    "marketing" (the built in marketing and fintech style), "american" (wording American readers may find unusual; advice only), "punctuation" (full stops, commas and apostrophes that are missing; advice only), or a JSON house style: {"name":"...","banned":["..."],"constructions":[{"id":"...","pattern":"...","max":1}]}
  --as-of      skip signs that did not exist yet at that month, to lint old text
  --include    also apply rules with these statuses (retired, candidate)
  --no-long-dashes  flag every long dash
  --offline    use only the rules that came with this version, and fetch nothing (also CHISEL_OFFLINE=1)
  --fix        write the mechanical fixes back to the file (tracking tags, leftover markers, showy verbs, long dashes). Nothing else is changed.
  --json       print the raw report

  chisel dashes shows every em dash and what should replace it. With --fix it writes the change: a comma, a colon, a full stop or brackets, as the sentence needs. Code and links are left alone. Exit code 1 while any are left.

A sign is a reason to read the wording again. It is not a finding about who wrote the text, and Chisel gives no score.
The rules update themselves, at most once a day. Only the rules are fetched. Your text never leaves your machine.
Exit code: 0 nothing strong found, 1 signs found, 2 could not run.`;

const die = (m) => { console.error(`chisel: ${m}`); process.exit(2); };
let args;
try {
  args = parseArgs({ allowPositionals: true, options: { format: { type: 'string' }, variety: { type: 'string' }, own: { type: 'string' }, profile: { type: 'string' }, 'as-of': { type: 'string' }, include: { type: 'string' }, json: { type: 'boolean' }, offline: { type: 'boolean' }, 'no-long-dashes': { type: 'boolean' }, fix: { type: 'boolean' }, help: { type: 'boolean' }, version: { type: 'boolean' } } });
} catch (e) { die(e.message); }
const { values: v, positionals: [cmd, ...files] } = args;
if (v.version) { console.log(pkg.version); process.exit(0); }
if (v.help || !cmd) { console.log(HELP); process.exit(cmd ? 0 : 2); }

const offline = v.offline || !!process.env.CHISEL_OFFLINE;
/** The newest rules we can trust: the saved copy if it is newer than the built in one, checked against the server once a day. */
async function currentPack(force = false) {
  if (offline) return { pack: DEFAULT_PACK, updated: false };
  const storage = fileStorage();
  const current = await loadStored(DEFAULT_PACK, storage);
  return refreshPack({ url: process.env.CHISEL_PACK_URL || OFFICIAL_PACK_URL, current, storage, force, timeoutMs: 3000 });
}

if (cmd === 'update') {
  if (offline) die('updating is turned off (--offline or CHISEL_OFFLINE).');
  const r = await currentPack(true);
  if (r.error) die(`could not fetch the newest rules: ${r.error}`);
  console.log(r.updated ? `rules updated to ${r.pack.version}` : `already the newest rules, ${r.pack.version}`);
  process.exit(0);
}
if (cmd === 'pack') {
  const { pack } = await currentPack();
  const i = packInfo(pack);
  if (v.json) console.log(JSON.stringify({ ...i, sources: pack.sources, attribution: pack.attribution, caveats: pack.caveats }, null, 2));
  else {
    const kinds = Object.entries(pack.varieties ?? {}).map(([id, x]) => `  ${id.padEnd(14)} ${x.name}: ${x.words.length} words`).join('\n');
    console.log(`${i.name} ${i.version}: ${i.rules} rules, built ${i.generatedAt.slice(0, 10)} (${i.ageDays} days ago${i.stale ? ', stale' : ''})\n${i.hash}\n\n${kinds ? `Kinds of English measured (--variety):\n${kinds}\n\n` : ''}${pack.attribution}\n\n${pack.caveats.map((c) => `  ${c}`).join('\n')}`);
  }
  process.exit(0);
}
if (cmd === 'dashes') {
  if (!files.length) die('give at least one file.');
  const format = v.format === 'plain' ? 'plain' : 'markdown', found = [];
  let left = 0;
  for (const f of files) {
    let text;
    try { text = readFileSync(f, 'utf8'); } catch (e) { die(`cannot read ${f}: ${e.code ?? e.message}`); }
    const { text: clean, removed } = removeEmDashes(text, { format });
    if (v.fix && removed.length) writeFileSync(f, clean);
    left += v.fix ? findEmDashes(clean, { format }).length : removed.length;
    if (v.json) { found.push({ file: f, fixed: !!v.fix, dashes: removed }); continue; }
    console.log(`${f}: ${removed.length} em ${removed.length === 1 ? 'dash' : 'dashes'} ${v.fix ? 'removed' : 'found'}`);
    for (const d of removed) {
      const line = text.slice(0, d.start).split('\n').length, near = (a, b) => text.slice(a, b).replace(/\s+/g, ' ');
      console.log(`  ${f}:${line}  ${near(Math.max(0, d.start - 30), d.start)}[${d.before.trim()} becomes ${JSON.stringify(d.after)}]${near(d.end, d.end + 30)}`);
    }
  }
  if (v.json) console.log(JSON.stringify(found.length === 1 ? found[0] : found, null, 2));
  process.exit(left ? 1 : 0);
}
if (cmd !== 'lint') die(`unknown command "${cmd}". Try chisel --help.`);
if (!files.length) die('give at least one file.');

const read = (f) => { try { return readFileSync(f, 'utf8'); } catch (e) { return die(`cannot read ${f}: ${e.code ?? e.message}`); } };
let profile;
if (v.profile === 'marketing') { const { marketingStyle } = await import('../dist/styles.js'); profile = marketingStyle(); }
else if (v.profile === 'american') { const { americanReaders } = await import('../dist/styles.js'); profile = americanReaders(); }
else if (v.profile === 'punctuation') { const { punctuationCheck } = await import('../dist/styles.js'); profile = punctuationCheck(); }
else if (v.profile) { try { profile = JSON.parse(read(v.profile)); } catch (e) { die(`the profile is not valid JSON: ${e.message}`); } }
if (v['no-long-dashes']) profile = mergeProfiles(profile?.name ?? 'house', profile ?? { name: 'house' }, { name: 'house', constructions: [NO_LONG_DASHES] });
const { pack, updated } = await currentPack();
if (updated) console.error(`chisel: rules updated to ${pack.version}`);
let own;
if (v.own) { const r = learnFrom(read(v.own), { pack }); if (!r.ok) die(`${v.own}: ${r.problem}`); own = r.own; }
const opts = { pack, own, format: v.format === 'plain' ? 'plain' : 'markdown', profile, variety: v.variety ? v.variety.split(',') : undefined, asOf: v['as-of'], include: v.include ? ['rising', 'active', 'fading', ...v.include.split(',')] : undefined };

let bad = false;
const out = [];
for (const f of files) {
  let text = read(f);
  let report = lint(text, opts);
  if (v.fix) {
    const fixed = applyFixes(text, report, pack);
    if (fixed.applied.length) { writeFileSync(f, fixed.text); text = fixed.text; report = lint(text, opts); console.error(`${f}: ${fixed.applied.length} mechanical ${fixed.applied.length === 1 ? 'fix' : 'fixes'} written`); }
  }
  if (!report.ok) bad = true;
  if (v.json) { out.push({ file: f, ...report }); continue; }
  console.log(`${f}: ${report.summary}`);
  for (const x of report.findings) console.log(`  ${f}:${x.line}:${x.column}  ${x.severity.padEnd(11)} ${x.sign}\n      "${x.text.replace(/\s+/g, ' ').slice(0, 90)}"  ${x.message}`);
  for (const w of report.warnings) console.log(`  note: ${w}`);
}
if (v.json) console.log(JSON.stringify(out.length === 1 ? out[0] : out, null, 2));
process.exit(bad ? 1 : 0);
