# How Chisel stays current

The rules are data in a pack, separate from the code. Two things happen without anyone doing anything.

## 1. Installed copies fetch new rules

The current pack is published at `https://chisel.extrafemi.com/pack.json`.

| how you use Chisel | does it update itself |
|---|---|
| the `chisel` command | yes, at most once a day. The pack is kept in `~/.cache/chisel`. `chisel update` fetches now |
| `createChisel()` | yes, in the background. `await chisel.refresh()` before the first check if it must use the newest rules |
| `lint()` | no. It uses the rules that came with the version you installed, and never touches the network |

Turn it off with `--offline` or `CHISEL_OFFLINE=1` on the command line, or `createChisel({ refreshUrl: false })` in code. Do this where a result must not change from one week to the next.

Only the pack is fetched. The text you check is never sent. A pack is used only if its shape is valid, its hash matches, it is newer than the one in use, and none of its patterns can run for a very long time. The hash catches a damaged file. It does not prove who made the pack: that rests on the https address. Supply `verify` if you need a signature.

## 2. A weekly job makes new rules

`.github/workflows/rules.yml` runs every Monday. It reads the "words to watch" boxes of the Wikipedia field guide, adds phrases Chisel does not catch yet, drops phrases the guide has removed, tests the result and commits it. The address above serves the pack from the main branch, so the change reaches everyone within a day, with no release.

Anyone can edit Wikipedia, so the job is limited on purpose:

- a phrase must be in the guide today and also as it stood a week ago;
- only plain words are taken, never a pattern;
- a phrase found in more than 1 percent of the human baseline is refused;
- at most 10 phrases are added in a run, and 150 in all;
- an added phrase is always weak, has no fix, and can never make a check fail;
- if the guide no longer looks like itself, nothing changes and the job fails, so a person looks.

Expect most weeks to add nothing. The guide changes slowly.

## Rules written by hand

Anything that can count as strong, or that changes your text, is written by a person in `packs/default.src.mjs`. Before it ships it is run over the human baseline (`node scripts/baseline.mjs`). A strong or unambiguous sign that fires on more than 2 percent of those texts is made weak.

## The human baseline

English Wikipedia articles as they read before 2022, so before ChatGPT. The exact revisions are pinned in `baseline/wikipedia.json` and `node scripts/human-baseline.mjs` fetches them. It is one kind of writing: careful, neutral reference prose. Marketing, email and chat are not measured.

## Not built

Measuring what current models actually write, week by week, against the baseline. It needs paid model calls. Until it exists, a new model's habits reach Chisel only once someone writes them down.

Chisel does not track AI detectors. They are closed and cannot be asked for their rules, and following them would turn this into a tool for evading them.
