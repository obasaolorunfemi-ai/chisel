# How the rulepack stays current

The rules are data in a pack, separate from the code. The code reads a pack, checks it, and uses it.

## What exists in 0.1.0

- The pack format (`schema: 1`), with a status and an era on every rule.
- Hashing and validation. A pack is refused if its shape is wrong, its hash does not match, a pattern could run for a very long time, or it carries no hash.
- A refresh that fetches only the pack, at most once a day, and applies it only if it is newer and valid. A pack saved by an earlier refresh is loaded first.
- A staleness warning on every report.
- The false positive gate (`scripts/baseline.mjs`).

## What is planned: the pipeline that builds packs

A scheduled job builds a new pack from three feeds and publishes it as a hashed file.

1. **The Wikipedia field guide, as a diff.** Watch the page's revision. When it changes, a model reads the diff and proposes rule changes: new words, new constructions, signs the page now marks as historical. The page is CC BY-SA, so the rules are paraphrased and attributed. These changes wait for a person to merge them.
2. **Measurement.** Every week, run a fixed prompt set through current models and compare word, phrase and construction frequency with a human baseline. Terms strongly over represented become candidates. Terms that fade are retired. This feed does not depend on any article, and it picks up a new model's habits within about a week of release. A rule built this way goes live by itself once it passes the gate below.
3. **Manual intake.** Papers and lists added by hand.

## The gate

A candidate becomes `rising` only if it fires on at most 2 percent of a human baseline written before 2022 (and on a baseline for the kind of writing you care about). Rules then move through `rising`, `active`, `fading` and `retired`.

## What this does not track

Chisel does not track AI detectors. They are closed and cannot be queried for their rules, and tracking them would turn this into an evasion tool. It tracks the signs themselves.
