# Chisel

A plain writing linter for AI assisted text. It finds the signs of machine written prose, says where, and says what it compared the text against.

Try it in your browser at https://chisel.extrafemi.com. The technical report is at https://research.extrafemi.com/read/chisel.

Chisel is **a few separate checks, not one**, in the way Assay is. Each has its own entry point and you use only the ones you need.

| check | what it does | model | network | import |
|---|---|---|---|---|
| **rules** | finds the signs a rule can see: chat leftovers, placeholders, tracking tags, stock phrases, "serves as", "not just X but Y", AI vocabulary in density | no | no | `@extrafemi-ai/chisel` or `/rules` |
| **judge** | finds the signs a rule cannot see, such as "this matters" with no reason given. You supply the model. Every flag must quote the text, and Chisel checks the quote is there | yours | no | `/judge` |
| **fix** | mechanical fixes only (a tracking tag, a leftover marker, "serves as a" to "is a"). An optional rewrite is checked so no number, link, DOI or name was added or lost | yours | no | `/fix` |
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

Severity has three levels. **Unambiguous**: words meant for the person asking, unfilled placeholders, tracking tags. **Strong**: stock phrases and shapes that are rarely written on purpose. **Weak**: a sign that only means something in numbers. One "not just X but Y" is weak. Two in the same text is strong. A single word like "pivotal" is weak. Several different words from the AI vocabulary list close together is strong.

## It keeps itself current

The rules are data, not code. The package ships with a dated snapshot, so it works offline and on private text. Give it an address and it checks for a newer pack in the background, at most once a day:

```js
import { createChisel } from '@extrafemi-ai/chisel';

const chisel = createChisel({ refreshUrl: 'https://example.org/chisel/default.json', storage });
chisel.lint(text);   // always uses the newest verified pack it has
```

- Only the pack is fetched. The text you lint never leaves your machine.
- A pack is applied only if its shape is valid, its hash matches, it is newer, and (if you set `verify`) its signature is accepted. Otherwise the pack in use keeps working.
- Every report says how old the pack is and warns when it is stale (45 days by default). The word lists decay within months as models change.
- Every rule carries a status (`rising`, `active`, `fading`, `retired`, `candidate`), the months it was common, and the section of the source guide it follows. Candidates and retired rules are never applied unless you ask.

See [docs/updates.md](docs/updates.md) for how a pack is built and what is still to come.

## House styles

A profile is your house style as data: banned phrases, and constructions allowed a fixed number of times. `banned` matches whole phrases. `bannedStarts` matches wherever a word starts with the phrase, so "unleash" also catches "unleashed", which is how most hard coded banned lists already behave.

```js
import { lint, marketingStyle } from '@extrafemi-ai/chisel';

// The built in marketing and fintech style: 24 stock phrases, "X is not Y. It is Z." allowed once,
// a percentage taken off an exchange rate called a depreciation, and US spellings.
const profile = marketingStyle({ banned: ['synergy'], antithesisCap: 1, fx: false, british: true });
lint(draft, { profile });
```

`marketingStyle` exists so a team moving a hard coded banned list into Chisel starts with the same coverage and not an empty profile. Before it shipped, a parity run over 966 sentences found no difference from the hard coded checks it replaces, apart from a phrase buried inside a longer word, which Chisel does not flag. `mergeProfiles` joins styles. On the command line, `--profile marketing` uses the built in style.

## Where the signs come from

The first source is the English Wikipedia field guide *Signs of AI writing* (text under CC BY-SA 4.0). The rules here are our own paraphrase and patterns, each tagged with the section it follows. That guide is descriptive: it lists observations, not rules, and it says its own word lists decay. Chisel keeps that caveat in every report.

Before a rule is allowed to be strong, it is run over text written by people before 2022 (`scripts/baseline.mjs`). A rule that fires on more than 2 percent of that text is demoted. The shipped baseline is developer documentation, which is narrow. Treat the numbers as a floor, and bring your own baseline for your kind of writing.

## Limits

- The pack lags reality by days to weeks.
- Word lists decay fastest. The `judge` check stays useful longest, and the rules are the cheap first pass.
- A flag is a reason to read the wording again. Many signs point at problems that remain when the wording changes: an invented citation, a claim with nothing behind it. Fix those, not only the words.
- English only.

## Licence

MIT. The rulepack attribution is in every pack.
