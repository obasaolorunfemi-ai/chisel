# Changelog

## 0.3.0 (unreleased)

**Kinds of English.** Words that models overuse are often ordinary in the formal English of Nigeria, Ghana, Kenya, India and elsewhere ("delve" is the best known case). `lint(text, { variety: 'nigerian' })` and `--variety nigerian` keep those words as weak marks that never count towards a strong one, and `judge(text, { variety })` tells the model check the writer's English. A pack lists its measured varieties under a new optional `varieties` field, which 0.2.0 ignores. A variety the pack has not measured adds a note and changes nothing.

- Fairer messages: with no variety given, a strong vocabulary mark names the kinds of English where some of its words are ordinary.
- New: `americanReaders()` and `--profile american`, an opt in house style for American readers ("kindly revert", "do the needful", "delve" and others). Its marks are weak and say they are a choice of audience, not a sign of AI.
- A profile construction may now carry its own `severity` and `sign`.
- The false alarm test runs per kind of English: `scripts/regional-baseline.mjs` pins news articles from before 2022, and `scripts/varieties.mjs` fails when any rule passes the limit for any of them. Results are in `docs/varieties.md`.

## 0.2.0 (2026-12-08)

**Chisel now updates itself.** The `chisel` command and `createChisel()` fetch the current rules from `https://chisel.extrafemi.com/pack.json`, at most once a day. A weekly job adds phrases newly listed by the Wikipedia field guide, as weak marks only, within the limits in `docs/updates.md`.

**Changed behaviour.** `createChisel()` now fetches by default; pass `refreshUrl: false` to stop it. The command line fetches by default; use `--offline` or `CHISEL_OFFLINE=1`. `lint()` is unchanged and never touches the network.

- 15 new rules, among them praise for the question ("Great question!"), model working notes, announcing openings, staged pauses, stacked hedges, padding, upbeat endings and invisible characters. The ideas come from the pattern lists of brandonwise/humanizer and Aboudjem/humanizer-skill (MIT); the expressions are Chisel's own. Newer chat tool citation markers are caught.
- Five more signs for the `judge` check, for habits a pattern cannot see.
- Fixed: the long dash fix never applied. A long dash between words now becomes a comma. It stays a weak sign: human writers use it too much for anything stronger.
- Changed: a weak sign that becomes strong when repeated now needs that many hits per 1,000 words, so long documents are not marked strong for being long.
- New: `marketingStyle({ noLongDashes: true })` and `--no-long-dashes` ban long dashes outright.
- New: `chisel update`, `--offline`, `fileStorage` from `@extrafemi-ai/chisel/node`, and `applyFixes` on the object from `createChisel`.
- The false alarm test now uses pinned Wikipedia revisions from before 2022, which anyone can fetch and rerun. On 224 passages (300,575 words), 6 (2.7%) showed a strong sign, and no single rule fired on more than 1.3%.
- The first run of the weekly job added two phrases, as weak marks.

## 0.1.1 (2026-12-08)

Packaging only. The path to the `chisel` command is written the way npm expects, so publishing no longer warns about it. First release through npm trusted publishing, with provenance.

## 0.1.0 (2026-12-06)

First version. Rules, judge, fix, profile and pack checks. A command line (`chisel lint`, `chisel pack`). A bundled pack of 31 rules (one is a candidate, not applied unless asked) built from the Wikipedia field guide
*Signs of AI writing* (revision 1389877657, read in full on 2026-12-06), each with a status, an era and a source section. Pack hashing, validation and a background
refresh that applies only a newer, verified pack. A false positive gate script. A built in marketing and fintech house style (`marketingStyle`, `--profile marketing`) with `bannedStarts` and `mergeProfiles`, so a hard coded banned list can move into Chisel without losing coverage. No dependencies.

Not in this version: the scheduled pipeline that builds new packs (Wikipedia diff, weekly measurement against current models, manual intake), a GitHub Action, a hosted endpoint.
