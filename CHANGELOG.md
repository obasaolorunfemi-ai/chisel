# Changelog

## 0.1.1 (2026-12-08)

Packaging only. The path to the `chisel` command is written the way npm expects, so publishing no longer warns about it. First release through npm trusted publishing, with provenance.

## 0.1.0 (2026-12-06)

First version. Rules, judge, fix, profile and pack checks. A command line (`chisel lint`, `chisel pack`). A bundled pack of 31 rules (one is a candidate, not applied unless asked) built from the Wikipedia field guide
*Signs of AI writing* (revision 1389877657, read in full on 2026-12-06), each with a status, an era and a source section. Pack hashing, validation and a background
refresh that applies only a newer, verified pack. A false positive gate script. A built in marketing and fintech house style (`marketingStyle`, `--profile marketing`) with `bannedStarts` and `mergeProfiles`, so a hard coded banned list can move into Chisel without losing coverage. No dependencies.

Not in this version: the scheduled pipeline that builds new packs (Wikipedia diff, weekly measurement against current models, manual intake), a GitHub Action, a hosted endpoint.
