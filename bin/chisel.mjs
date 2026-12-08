#!/usr/bin/env node
// The command line.
//   chisel lint FILE [FILE ...] [--format plain|markdown] [--profile FILE.json] [--as-of YYYY-MM] [--include retired,candidate] [--json] [--fix]
//   chisel pack                    which rulepack is in use, how old it is, and what it was built from
// Exit code: 0 no unambiguous or strong signs, 1 signs found, 2 could not run.
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { createRequire } from 'node:module';
import { lint, applyFixes, DEFAULT_PACK, packInfo } from '../dist/index.js';

const pkg = createRequire(import.meta.url)('../package.json');
const HELP = `chisel ${pkg.version}: a plain writing linter for AI assisted text

  chisel lint FILE... [--format plain|markdown] [--profile FILE] [--as-of YYYY-MM] [--include STATUS,...] [--fix] [--json]
  chisel pack

  --format     markdown (default) allows Markdown marks; plain flags them
  --profile    "marketing" (the built in marketing and fintech style), or a JSON house style: {"name":"...","banned":["..."],"constructions":[{"id":"...","pattern":"...","max":1}]}
  --as-of      skip signs that did not exist yet at that month, to lint old text
  --include    also apply rules with these statuses (retired, candidate)
  --fix        write the mechanical fixes back to the file (tracking tags, leftover markers, showy verbs). Nothing else is changed.
  --json       print the raw report

A sign is a reason to read the wording again. It is not a finding about who wrote the text, and Chisel gives no score.
Exit code: 0 nothing strong found, 1 signs found, 2 could not run.`;

const die = (m) => { console.error(`chisel: ${m}`); process.exit(2); };
let args;
try {
  args = parseArgs({ allowPositionals: true, options: { format: { type: 'string' }, profile: { type: 'string' }, 'as-of': { type: 'string' }, include: { type: 'string' }, json: { type: 'boolean' }, fix: { type: 'boolean' }, help: { type: 'boolean' }, version: { type: 'boolean' } } });
} catch (e) { die(e.message); }
const { values: v, positionals: [cmd, ...files] } = args;
if (v.version) { console.log(pkg.version); process.exit(0); }
if (v.help || !cmd) { console.log(HELP); process.exit(cmd ? 0 : 2); }

if (cmd === 'pack') {
  const i = packInfo(DEFAULT_PACK);
  if (v.json) console.log(JSON.stringify({ ...i, sources: DEFAULT_PACK.sources, attribution: DEFAULT_PACK.attribution, caveats: DEFAULT_PACK.caveats }, null, 2));
  else {
    console.log(`${i.name} ${i.version}: ${i.rules} rules, built ${i.generatedAt.slice(0, 10)} (${i.ageDays} days ago${i.stale ? ', stale' : ''})\n${i.hash}\n\n${DEFAULT_PACK.attribution}\n\n${DEFAULT_PACK.caveats.map((c) => `  ${c}`).join('\n')}`);
  }
  process.exit(0);
}
if (cmd !== 'lint') die(`unknown command "${cmd}". Try chisel --help.`);
if (!files.length) die('give at least one file.');

const read = (f) => { try { return readFileSync(f, 'utf8'); } catch (e) { return die(`cannot read ${f}: ${e.code ?? e.message}`); } };
let profile;
if (v.profile === 'marketing') { const { marketingStyle } = await import('../dist/styles.js'); profile = marketingStyle(); }
else if (v.profile) { try { profile = JSON.parse(read(v.profile)); } catch (e) { die(`the profile is not valid JSON: ${e.message}`); } }
const opts = { format: v.format === 'plain' ? 'plain' : 'markdown', profile, asOf: v['as-of'], include: v.include ? ['rising', 'active', 'fading', ...v.include.split(',')] : undefined };

let bad = false;
const out = [];
for (const f of files) {
  let text = read(f);
  let report = lint(text, opts);
  if (v.fix) {
    const fixed = applyFixes(text, report);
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
