# Chisel

A plain writing linter for AI assisted text. It finds the signs of machine written prose, says where, and says what it compared the text against.

Try it in your browser at https://chisel.extrafemi.com. The technical report is at https://research.extrafemi.com/read/chisel.

Chisel is **a few separate checks, not one**, in the way Assay is. Each has its own entry point and you use only the ones you need.

| check | what it does | model | network | import |
|---|---|---|---|---|
| **rules** | finds the signs a rule can see: chat leftovers, placeholders, tracking tags, stock phrases, "serves as", "not just X but Y", AI vocabulary in density | no | no | `@extrafemi-ai/chisel` or `/rules` |
| **judge** | finds the signs a rule cannot see, such as "this matters" with no reason given. You supply the model. Every flag must quote the text, and Chisel checks the quote is there | yours | no | `/judge` |
| **fix** | mechanical fixes only (a tracking tag, a leftover marker, "serves as a" to "is a", a long dash to a comma). An optional rewrite is checked so no number, link, DOI or name was added or lost | yours | no | `/fix` |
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

To ban long dashes outright, use `marketingStyle({ noLongDashes: true })`, or `--no-long-dashes` on the command line.

`marketingStyle` exists so a team moving a hard coded banned list into Chisel starts with the same coverage and not an empty profile. Before it shipped, a parity run over 966 sentences found no difference from the hard coded checks it replaces, apart from a phrase buried inside a longer word, which Chisel does not flag. `mergeProfiles` joins styles. On the command line, `--profile marketing` uses the built in style.

## Where the signs come from

The first source is the English Wikipedia field guide *Signs of AI writing* (text under CC BY-SA 4.0). Further habits follow ideas in the pattern lists of [brandonwise/humanizer](https://github.com/brandonwise/humanizer) and [Aboudjem/humanizer-skill](https://github.com/Aboudjem/humanizer-skill) (both MIT). The rules here are our own paraphrase and patterns, each tagged with where it came from. We did not take those projects' scores, or anything meant for getting past detectors. That guide is descriptive: it lists observations, not rules, and it says its own word lists decay. Chisel keeps that caveat in every report.

Before a rule is allowed to be strong, it is run over text written by people before 2022 (`scripts/baseline.mjs`). A rule that fires on more than 2 percent of it is demoted. The baseline is English Wikipedia as it read before 2022, pinned so you can fetch it and rerun the test. On 224 passages (300,575 words), 6 (2.7 percent) showed a strong sign. It is one careful kind of writing, so bring your own baseline for yours.

## Limits

- The pack lags reality by days to weeks.
- Word lists decay fastest. The `judge` check stays useful longest, and the rules are the cheap first pass.
- A flag is a reason to read the wording again. Many signs point at problems that remain when the wording changes: an invented citation, a claim with nothing behind it. Fix those, not only the words.
- English only.

## Licence

MIT. The rulepack attribution is in every pack.
