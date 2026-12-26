# Chisel

A plain writing linter for AI assisted text. It finds the signs of machine written prose, says where, and says what it compared the text against.

Try it in your browser at https://chisel.extrafemi.com. The technical report is at https://research.extrafemi.com/read/chisel.

Chisel is **a few separate checks, not one**, in the way Assay is. Each has its own entry point and you use only the ones you need.

| check | what it does | model | network | import |
|---|---|---|---|---|
| **rules** | finds the signs a rule can see: chat leftovers, placeholders, tracking tags, stock phrases, "serves as", "not just X but Y", AI vocabulary in density | no | no | `@extrafemi-ai/chisel` or `/rules` |
| **judge** | finds the signs a rule cannot see, such as "this matters" with no reason given. You supply the model. Every flag must quote the text, and Chisel checks the quote is there | yours | no | `/judge` |
| **fix** | mechanical fixes only (a tracking tag, a leftover marker, "serves as a" to "is a", an em dash to the punctuation the sentence needs). An optional rewrite is checked so no number, link, DOI or name was added or lost | yours | no | `/fix` |
| **profile** | your house style as data: banned phrases, and constructions allowed a fixed number of times | no | no | `/profile` |
| **pack** | the rules as versioned, dated, hashed data, refreshed without a new release | no | the pack only | `/pack` |

## What it will not do

- It never gives a "human score" or a probability. It cannot know who wrote a text, and neither can a detector. See *A score is not a defence*.
- It is not a way to beat AI detectors. It tracks the signs themselves, in the open, and says when a sign has gone out of date.
- It does not flag good grammar, formal words, transitions on their own, bland tone or the presence of citations. The source guide lists those as unreliable, and flagging them punishes good writers.
- It does not check that citations are real. That is Assay's job. Run Chisel first, then Assay on the final wording.

## Use

```js
import { lint } from '@extrafemi-ai/chisel';

const report = lint(draft, { format: 'plain' });
report.ok;          // false when a strong or unambiguous sign was found
report.summary;     // one plain sentence
report.comparedWith // "the signs in chisel-default 2026.12.06 (built 2026-12-06)"
for (const f of report.findings) console.log(f.line, f.severity, f.sign, f.text);
```

```
npx @extrafemi-ai/chisel lint draft.md --format plain
```

Severity has three levels. **Unambiguous**: words meant for the person asking, unfilled placeholders, tracking tags. **Strong**: stock phrases and shapes that are rarely written on purpose. **Weak**: a sign that only means something in numbers. One "not just X but Y" is weak. Two in a short text is strong; a long document needs two in every thousand words. A single word like "pivotal" is weak. Several different words from the AI vocabulary list close together is strong.

## It updates itself

New signs appear within months, so the rules are data and they arrive without a new release.

```bash
npx @extrafemi-ai/chisel lint draft.md   # fetches new rules at most once a day
```

```js
import { createChisel } from '@extrafemi-ai/chisel';

const chisel = createChisel();   // fetches new rules in the background
await chisel.refresh();          // or wait for them
chisel.lint(text);
```

- The current pack is at `https://chisel.extrafemi.com/pack.json`. A weekly job adds phrases newly listed by the field guide, as weak marks only.
- Only the rules are fetched. The text you check never leaves your machine.
- `lint()` on its own never touches the network. To pin the command line or `createChisel`, use `--offline`, `CHISEL_OFFLINE=1` or `{ refreshUrl: false }`.
- Every rule carries a status (`rising`, `active`, `fading`, `retired`, `candidate`), the months it was common, and where it came from. Candidates and retired rules are never applied unless you ask.

[docs/updates.md](docs/updates.md) has the limits on what the weekly job may do.

## House styles

A profile is your house style as data: banned phrases, and constructions allowed a fixed number of times. `banned` matches whole phrases. `bannedStarts` matches wherever a word starts with the phrase, so "unleash" also catches "unleashed", which is how most hard coded banned lists already behave.

```js
import { lint, marketingStyle } from '@extrafemi-ai/chisel';

// The built in marketing and fintech style: 24 stock phrases, "X is not Y. It is Z." allowed once,
// a percentage taken off an exchange rate called a depreciation, and US spellings.
const profile = marketingStyle({ banned: ['synergy'], antithesisCap: 1, fx: false, british: true });
lint(draft, { profile });
```

### Em dashes

```js
import { findEmDashes, removeEmDashes } from '@extrafemi-ai/chisel';

removeEmDashes('The bus was late — we walked home.').text;             // The bus was late. We walked home.
removeEmDashes('My brothers — Ade, Tunde and Femi — came home.').text; // My brothers (Ade, Tunde and Femi) came home.
findEmDashes(draft); // where each one is and what should replace it; nothing is changed
```

`chisel dashes FILE` does the same on the command line, and `--fix` writes the change. The sentence decides what goes in: a comma, a colon, a full stop, brackets, or "to" between figures. Words are never changed. It works from patterns, so read the changed sentences again.

To mark every long dash as a break of house style, use `marketingStyle({ noLongDashes: true })`, or `--no-long-dashes` on the command line.

`marketingStyle` exists so a team moving a hard coded banned list into Chisel starts with the same coverage and not an empty profile. Before it shipped, a parity run over 966 sentences found no difference from the hard coded checks it replaces, apart from a phrase buried inside a longer word, which Chisel does not flag. `mergeProfiles` joins styles. On the command line, `--profile marketing` uses the built in style.

### Writing for American readers

`americanReaders()` (`--profile american`) marks wording that is correct English but that many American readers find unusual: "kindly revert", "do the needful", "prepone", "discuss about", "as at" a date, and "delve", which since 2024 many of them take as a sign of AI writing. Every mark is weak and says it is a choice of audience, not a sign of AI. Pass `except: ['delve']` to leave out any item.

## Kinds of English

Words that models overuse are often ordinary in the formal English taught in Nigeria, Ghana, Kenya, India and elsewhere. "Delve" is the best known case. Tell Chisel which English the writer uses, and the words the pack has measured as ordinary there stay marked as weak signs but never count towards a strong mark:

```js
lint(draft, { variety: 'nigerian' });
judge(draft, { variety: 'nigerian' }); // the model check is told the writer's English too
```

```
chisel lint draft.md --variety nigerian
chisel pack            # lists the kinds of English the pack has measured
```

A kind of English the pack has not measured gives a note and changes nothing. With no variety given, a strong vocabulary mark names the kinds of English where some of those words are ordinary, so the reader can check again.

A word is ordinary when it is in at least 3% of that kind of English's passages. The lists come from measurement, not from a guess about who writes how: news from before 2022, captured by the Internet Archive, run through every rule (`scripts/regional-baseline.mjs`, `scripts/varieties.mjs`). [docs/varieties.md](docs/varieties.md) has the numbers.

## Missing punctuation

`punctuationCheck()` (`--profile punctuation`) marks likely slips: a paragraph with no full stop, a very long sentence with no pause, a missing comma after an opener, a missing apostrophe or space, a question with no question mark. Every mark is weak. A slip is not a sign of AI, and each message says so.

```js
lint(draft, { profile: punctuationCheck() });
```

## Check against your own writing

"Normal for me" takes the writer's word for it. This looks at evidence: something the same person wrote before.

```js
import { learnFrom, lint } from '@extrafemi-ai/chisel';
const { ok, own, problem } = learnFrom(oldEssay);   // at least 150 words
lint(draft, { own });
```

```
chisel lint draft.md --own old-essay.txt
```

Listed words and habits found in the earlier writing still show, but only as weak marks, and never count towards a strong one. `own` holds list words and rule ids, never the writing, so it is safe to store. Writing with chat leftovers in it is refused, and an unambiguous sign always counts. Chisel cannot tell whether the sample is really the person's own, so it is a help for writers and not proof for anyone else.

`usedBefore('crucial')` returns the kinds of English whose news from before 2022 has the word, with the counts.

## A history of corrections

Which corrections do people keep, and which do they undo? `createHistory` counts them. It is off unless you make one.

```js
import { createChisel, createHistory, historyTotals } from '@extrafemi-ai/chisel';
import { fileItems } from '@extrafemi-ai/chisel/node'; // in a browser, pass localStorage

const history = createHistory({ storage: fileItems('chisel-history.json') });
const chisel = createChisel({ history });

const { text, batch } = chisel.applyFixes(draft, chisel.lint(draft));
batch.settle(textThePersonSaved); // counts each correction as kept, changed or undone
batch.undo();                     // or: they took them all back
historyTotals(history.rows);      // [{ rule, change: 'em dash to comma', made, kept, changed, undone, normal }]
```

A row holds the rule, the kind of change, the kind of English chosen and the month, with counts. It never holds the wording, the document, the day or the person. Chisel never sends it anywhere. Rule names are stored, so do not put anything private in the name of a house style. `settle` compares about ten characters on each side of a correction, so an edit right next to one counts as changed. If you keep a history for other people, tell them.

The counts are a reason to look at a rule, not a vote: people accept fixes out of habit, and a few busy users can outweigh everyone else. Nothing changes a rule by itself.

## Normal for me

A writer can say a mark is normal for them, and it stays off for them. Nothing is sent anywhere, and the rules do not change for anyone else.

```js
import { createDismissals, lint } from '@extrafemi-ai/chisel';

const mine = createDismissals({ storage: localStorage });
const report = lint(draft, { dismissed: mine.list });
mine.add(report.findings[0]);  // null if it cannot be dismissed
mine.remove(mine.list[0]);     // or mine.clear()
```

- Dismissed wording counts towards nothing, so it cannot help push other words up to a strong mark. `report.dismissed` says how many marks were left out.
- Short wording, such as "delve", is remembered as it is. For a longer match, or one with a number or an address in it, only the rule is remembered, so no sentence of the writer's is ever stored.
- An unambiguous sign cannot be dismissed. A pasted chat reply is a mistake in the text, not a way of writing.

## Where the signs come from

The first source is the English Wikipedia field guide *Signs of AI writing* (text under CC BY-SA 4.0). Further habits follow ideas in the pattern lists of [brandonwise/humanizer](https://github.com/brandonwise/humanizer) and [Aboudjem/humanizer-skill](https://github.com/Aboudjem/humanizer-skill) (both MIT). The rules here are our own paraphrase and patterns, each tagged with where it came from. We did not take those projects' scores, or anything meant for getting past detectors. That guide is descriptive: it lists observations, not rules, and it says its own word lists decay. Chisel keeps that caveat in every report.

Before a rule is allowed to be strong, it is run over text written by people before 2022 (`scripts/baseline.mjs`). A rule that fires on more than 2 percent of it is demoted. The baseline is English Wikipedia as it read before 2022, plus news from before 2022 in six kinds of English (American, British, Ghanaian, Indian, Kenyan and Nigerian), all pinned so you can fetch them and rerun the test (`scripts/varieties.mjs`). A rule must pass for every one of them. With pack 2026.12.21.2, none of 224 Wikipedia passages (300,575 words) showed a strong sign. Of 361 news articles, no rule fired on more than 2 percent of any kind of English, except three rules that each fired on 1 of only 20 American articles. The numbers are in [docs/varieties.md](docs/varieties.md). News and reference prose are only two kinds of writing, so bring your own baseline for yours.

## Limits

- The pack lags reality by days to weeks.
- Word lists decay fastest. The `judge` check stays useful longest, and the rules are the cheap first pass.
- A flag is a reason to read the wording again. Many signs point at problems that remain when the wording changes: an invented citation, a claim with nothing behind it. Fix those, not only the words.
- English only.

## Licence

MIT. The rulepack attribution is in every pack.
