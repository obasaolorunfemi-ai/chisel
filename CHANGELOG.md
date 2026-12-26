# Changelog

## 0.7.0 (2026-12-26)

**A history of corrections.** `createHistory()` counts the corrections Chisel makes and what became of them: kept, changed to something else, or undone. It holds the rule, the kind of change, the kind of English chosen and the month. It never holds the wording, the document or the day, Chisel never sends it anywhere, and it never changes a rule. It is off in the package unless you create one and pass it to `createChisel({ history })`. The checker at chisel.extrafemi.com/check/ keeps one in the visitor's own browser, where they can see it, download it, delete it or turn it off.

- `fileItems(path)` in `@extrafemi-ai/chisel/node` keeps a history, or dismissals, in a file.

## 0.6.0 (2026-12-26)

**Take every em dash out.** `removeEmDashes(text)` finds each one, however it is typed, and puts in what the sentence needs: commas around an aside, brackets when the aside has commas of its own, a colon after a label or before a list, a full stop between two sentences, "to" between two figures. No word is changed. Code and links are left alone. `findEmDashes(text)` lists them and changes nothing. On the command line it is `chisel dashes FILE`, with `--fix` to write the change. The checker at chisel.extrafemi.com/check/ has a button for it.

- The ordinary fixes (`applyFixes`, `--fix`) use the same choice. They used to put a comma everywhere.
- An em dash is still a weak sign. Taking it out is a choice of style and says nothing about who wrote the text.

## 0.5.0 (2026-12-25)

**Check against your own writing.** `learnFrom(text)` reads something the same person wrote before and returns the listed words and habits found in it. Pass that to `lint(text, { own })`, or use `--own FILE`, and they still show but never count towards a strong mark. Only list words and rule ids are kept, never the writing. It needs at least 150 words, refuses writing with chat leftovers in it, and never excuses an unambiguous sign. The checker at chisel.extrafemi.com/check/ has a panel for it.

**Missing punctuation.** `punctuationCheck()` and `--profile punctuation` mark a paragraph with no full stop, a very long sentence with no pause, a missing comma after an opener, a missing apostrophe, a missing space after a comma or full stop, and a question with no question mark. Every mark is weak and says it is a slip, not a sign of AI. It is off unless you ask for it. The checker on the site has it on, with a switch.

- A profile construction may be `caseSensitive`.
- A sentence break fix no longer leaves a stray space before a double hyphen.
- `packs/words.json` lists the vocabulary words with the year each was first used and a real sentence that has it, linked to its source. The weekly job keeps it in step with the rules, and it is served at chisel.extrafemi.com/words.json.

**Where a word was used before ChatGPT.** Each measured kind of English now carries how many passages were read and how many had each listed word. `usedBefore(word)` looks it up, and the checker shows it under a mark.

## Pack 2026.12.25.2 (2026-12-25)

- The em dash rule now catches the dash in every position: with or without spaces, after a quote or bracket, at the end of a line, and written as a spaced en dash or two hyphens. It used to need a space on both sides.
- It stays weak. In the news from before 2022 that Chisel measures against, 25% of American and 10% of Indian articles used three or more in 1,000 words, against 7% of the AI answers in the benchmark. A dash alone cannot tell a person from a model. `scripts/dashes.mjs` repeats the count.

## Pack 2026.12.25 (2026-12-25)

- A word is ordinary in a kind of English when it is in at least 3% of its passages. It no longer has to be twice as common there as in American and British news: what matters is that people there write it. This adds "crucial" for Ghanaian, Indian and Nigerian English and "robust" for Nigerian English.
- Every measured kind of English is listed, so Nigerian, Kenyan, British and American can be chosen too.

## 0.4.0 (2026-12-25)

**Normal for me.** A writer can dismiss a mark and it stays off for them. `createDismissals({ storage })` remembers dismissals on the person's own device, and `lint(text, { dismissed })` leaves them out before anything is counted. Nothing is sent anywhere. Unambiguous signs cannot be dismissed, and no full sentence is ever stored. The checker at chisel.extrafemi.com/check/ has a button for it on each mark, and a list to undo it.

## Pack 2026.12.21.2 (2026-12-21)

Rules only; no new release of the package is needed, since clients fetch the pack.

- Two rules are now weak: stock phrases that claim importance (`significance-stock`), and an opinion given to a vague group (`vague-attribution`). As strong signs they fired on human news from before 2022 above the 2% limit: 4.1% of Ghanaian articles, and 4.1% of British and 3.2% of Indian articles. They are still marked, and `rewrite` no longer starts on them alone.
- On the Wikipedia baseline no passage now shows a strong sign (it was 6 of 224). Three rules still fire on 1 of the 20 American news articles; that sample is too small to act on.

## 0.3.0 (2026-12-19)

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
