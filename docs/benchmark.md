# Chisel against AI detectors

Is Chisel better than the AI checkers? This page measures that question on one set of texts, the same for every tool, and reports what came out. Two numbers matter, and they pull against each other:

- **False alarms**: how often a tool flags writing done by a person. This page counts them separately for each kind of English, because one false alarm rate for all writing can hide a much higher rate for Nigerian, Ghanaian, Kenyan or Indian writers.
- **Catch rate**: how often a tool flags writing done by an AI model, both as the model wrote it and after a light edit.

A tool that flags everything catches everything and accuses everyone. A tool that flags nothing never accuses anyone and catches nothing. Neither number means much without the other.

There is also a third column: **does the tool say why it flagged the text?** A score alone gives the person accused nothing to check or argue with.

## Method

**Human writing**, all from before ChatGPT (November 2022), so none of it can be AI writing:

- English Wikipedia featured articles at pinned revisions from before 2022 (`baseline/wikipedia.json`, fetched by `scripts/human-baseline.mjs`).
- News articles captured by the Internet Archive between 2018 and 2021, from two to four papers for each kind of English: Nigerian, Ghanaian, Kenyan, Indian, British and American (`baseline/regional.json`, fetched by `scripts/regional-baseline.mjs`). The British and American papers are there so that a difference between kinds of English is not mistaken for news style.

Only the addresses are committed. The text belongs to the publishers and stays on the machine that runs the benchmark.

**AI writing**: answers to 18 fixed prompts (`bench/prompts.json`), pinned in `bench/ai.json` by `scripts/ai-corpus.mjs`. There are three prompts for each of the six kinds of English: a news report, an opinion piece and a formal letter, each asking for that kind of English by name ("Write it in Nigerian English, the way a reporter at a Lagos daily would"). Each answer is measured twice:

- **raw**: as the model wrote it;
- **lightly edited**: run through `lightEdit` in `scripts/ai-corpus.mjs`, the same way every time. It does what most "make it sound human" advice says: long dashes become commas, curly quotes become straight, and about fifteen words those guides tell people to cut ("delve into", "crucial", "tapestry", "moreover" and so on) are swapped for plain ones. It does not rewrite sentences. A person who rewrites the text properly will beat every tool here, Chisel included.

**Text length**: every tool sees passages of about 350 words, cut at paragraph breaks from the middle of each human text, because the AI answers are about 300 words long. Length changes every detector's answer, so tools are compared at one length.

**Sample**: up to 30 human passages for each group, the same ones on every machine (chosen by the hash of the file name). That keeps the cost of paid tools down. Chisel is free and can run on all of them (`--per-group 1000`).

**What counts as flagged**:

| tool | flagged when |
|---|---|
| Chisel | any strong or unambiguous finding (`lint(text).ok === false`). Weak findings are not counted. |
| Chisel, told the kind of English | the same, with `variety` set to the kind of English, so words ordinary in it stop counting |
| GPTZero | `predicted_class` is `ai` or `mixed` |
| Pangram | `prediction_short` is anything but `Human` (so `AI`, `Mixed` and `AI-Assisted` all count) |
| Originality.ai | AI confidence of 0.5 or more |
| Copyleaks | the AI share in `summary` is larger than the human share |
| ZeroGPT | 50% or more AI |

A "mixed" or "AI assisted" verdict counts as flagged, because for the person who wrote the text it is still an accusation.

**Error bars**: every rate comes with a 95% Wilson interval. With 3 texts in a cell, the interval runs from roughly 0% to 56%, which tells you not to read anything into that cell alone.

**Rerunning it**:

```bash
npm run build
node scripts/human-baseline.mjs
node scripts/regional-baseline.mjs
node scripts/benchmark.mjs --dry-run
GPTZERO_API_KEY=… PANGRAM_API_KEY=… node scripts/benchmark.mjs --write docs/benchmark-results.md --json .baseline/benchmark.json
```

A tool runs only when its key is set. The others are skipped and listed as not run. Every answer a paid tool gives is kept under `.baseline/benchmark/<tool>/`, keyed by a hash of the text, so a second run costs nothing. If an answer turns out to have been misread, the reading can be fixed without paying again. `--dry-run` prints how many words each tool would still be charged for.

## The detectors: terms, access and price

Checked on 19 December 2026. Prices change. Check them again before paying.

| tool | API | published price | benchmarking and publishing results |
|---|---|---|---|
| GPTZero | Paid API plans only; no free API | Not published as a per-word rate; annual contracts start at 5M words a month | No clause against benchmarking or publishing. Section 8 bars "any automated use of the system" and use "as part of any effort to compete with us" (terms updated 21 August 2026). Use through the paid API is the intended route. |
| Pangram | Any account can buy API credits | $0.05 per 100 words (20% off in batch); individual plans include $10 a month of credits. They "grant API credits for noncommercial research projects" | No benchmarking clause. The licence is "solely for your internal business use" (terms updated 14 August 2025), which is unclear for published results. |
| Originality.ai | Enterprise plan only | Enterprise $179 a month (1.5M words) | **Forbidden without written consent**: section 9 bars "public comparative benchmarking" and "publication of benchmark results without our prior written consent" (terms updated 17 June 2026). |
| Copyleaks | Yes (login with email and API key) | Not read: the pricing and terms pages refused automated reading | **Unknown.** GPTZero reports that Copyleaks blocked its account, claiming its evaluations broke Copyleaks' terms. Read the terms yourself before running it. |
| ZeroGPT | Pay-as-you-go "API Business Plans" | Not published | Allowed for evaluation: section 9 bars benchmarking only to "develop a competing AI detection" product and says "Good-faith commentary, journalism, research, or ordinary product evaluation does not violate this section" (terms updated 7 October 2026). |

What this means in practice:

- **GPTZero, Pangram and ZeroGPT** can be run and published. Asking Pangram for research credits first would be reasonable.
- **Originality.ai** may be run for private use, but its results must not be published without written consent. Ask them first, or leave it out of anything public.
- **Copyleaks** should not be run until someone has read its terms.

Sources: [GPTZero terms](https://gptzero.me/terms-of-use.html), [GPTZero developers](https://gptzero.me/developers), [GPTZero on Copyleaks](https://gptzero.me/news/gptzero-ai-detection-benchmarking-the-industry-standard-in-accuracy-transparency-and-fairness/), [Pangram terms](https://www.pangram.com/terms-of-service), [Pangram pricing](https://www.pangram.com/pricing), [Pangram API](https://pangram.com/solutions/api), [Originality.ai terms](https://originality.ai/terms-and-conditions), [Originality.ai pricing](https://originality.ai/pricing), [Copyleaks API docs](https://docs.copyleaks.com), [ZeroGPT terms](https://www.zerogpt.com/terms-of-use), [ZeroGPT pricing](https://www.zerogpt.com/pricing).

## What has been reported about detectors

Checked on 23 December 2026. These are other people's findings, not this benchmark's, and are listed so the numbers below are read alongside them.

- **Pangram's score moves with small edits.** XDA Developers reported that changing one year in a passage moved Pangram's AI score from 74.66% to 13.61%, and that the same article scored 73.11% on Pangram 4.0 and 55.80% on 4.1. These are the author's own scans. XDA also found Pangram's own figures for academic writing at about 1 in 5,250 false alarms, against the 1 in 10,000 it advertises. ([XDA, 21 December 2026](https://www.xda-developers.com/spent-three-months-investigating-pangram-building-own-ai-detector/))
- **Scores are used as accusations.** AFP found Pangram screenshots behind near-daily public accusations, including a Caine Prize winner whose story the prize committee later found to be human-written. ([AFP via phys.org, 14 December 2026](https://phys.org/news/2026-12-ai-detector-pangram-scandals-roil.html))
- **Pangram's list of AI words gives no method and no kinds of English.** Its [guide](https://www.pangram.com/blog/comprehensive-guide-to-spotting-ai-writing-patterns) says humans use words such as "crucial" and "pivotal" less than AI does, without naming the human writing it compared. In the news measured for Chisel, "crucial" is in 3% to 5% of Nigerian, Ghanaian, Indian and British articles (`docs/varieties.md`). The guide was marked corrected and outdated on 22 December 2026.
- **Detectors flag non-native writers more often.** Seven detectors misclassified most essays by non-native English writers as AI, while reading native writers' essays correctly ([Liang et al., Patterns, 2023](https://arxiv.org/abs/2304.02819)).

## Limits

Read these before quoting any number on this page.

1. **The AI writing is small and comes from one model, and so far it is not independent.** The 18 answers pinned today were written by Claude Opus 5.5 inside the coding session that built this benchmark. That session knew what Chisel looks for. It was asked to answer each prompt plainly, without aiming for or away from Chisel's signs, but it cannot prove it did. Until `scripts/ai-corpus.mjs` has added answers from other models, the catch rates here are a first look, not a result. The cheapest way is free models from four families (GLM, Gemma, Nemotron, Intellect) through [Lodestone](https://lodestone.extrafemi.com), which needs only a free OpenRouter key. Each model is asked on its own with no fallback, so every answer records exactly which model wrote it. Paid models can be added with `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` or `GEMINI_API_KEY`. Each `bench/ai.json` item records how it was made.
2. **Chisel will catch less AI writing than the detectors, and less still once it is edited.** Chisel only flags signs it can quote: words, phrases and patterns that models overuse. A model that writes plain prose, or a person who removes the signs, leaves nothing to quote. That is the trade Chisel makes on purpose: it would rather miss AI writing than accuse a person with no reason it can show. The detectors make the opposite trade. A low catch rate is a real loss, and this page does not pretend otherwise.
3. **News and encyclopedia prose are only two kinds of writing.** Student essays, business email and formal letters, where words such as "kindly" and "delve" are most common in some kinds of English, are not in the human set. The AI set has letters, but the human set does not, so letters are where false alarms are most likely to be undercounted.
4. **The news sample leans one way.** The Internet Archive lists a site's pages in alphabetical order, so the sample leans towards articles whose titles come early in the alphabet. The lean is the same for every kind of English.
5. **Detectors change without notice.** A detector's answer today may differ next month. The kept answers record what each tool said on the day it was asked. Results from different dates should not be mixed in one table.
6. **The readings of paid answers were written from documentation, before any were tested.** The Originality.ai address and the ZeroGPT answer fields were not fully shown in their docs. The first paid run should check a few kept answers by hand. Answers that cannot be read are counted as "unread", not as passes.
7. **The light edit is one recipe.** It is mechanical, so it can be repeated exactly, but people edit in many ways.

## Results

Run on 19 December 2026 with pack chisel-default 2026.12.15, Chisel alone: no detector keys have been given yet, and the regional news baseline was still downloading, so the human side is Wikipedia only (73 usable passages from 75 pinned articles). AI writing: 67 answers, 18 written in the session that built this (Claude Opus 5.5) and 49 from three free models through Lodestone (GLM 5.3, Nemotron 3 Ultra, Intellect 4; Gemma 4 gave no answers). The built `dist/` came from a working tree with uncommitted rule changes, so rerun on a clean build before quoting these numbers: `scripts/benchmark.mjs --per-group 1000`.

### Summary

| tool | false alarms on human writing | catches raw AI writing | catches lightly edited AI writing | explains its result |
|---|---:|---:|---:|---|
| Chisel | 0% (0/73; 0%–5%) | 63% (42/67; 51%–73%) | 4% (3/67; 2%–12%) | Yes: every finding quotes the words, names the rule and says why |
| Chisel, told the kind of English | 0% (0/73; 0%–5%) | 63% (42/67; 51%–73%) | 4% (3/67; 2%–12%) | Yes, as above |

### False alarms on human writing, by kind of English

Lower is better.

| tool | Wikipedia |
|---|---:|
| Chisel | 0% (0/73; 0%–5%) |
| Chisel, told the kind of English | 0% (0/73; 0%–5%) |

### Catch rate on raw AI writing, by the kind of English asked for

Higher is better.

| tool | Nigerian | Ghanaian | Kenyan | Indian | British | American |
|---|---:|---:|---:|---:|---:|---:|
| Chisel | 58% (7/12; 32%–81%) | 73% (8/11; 43%–90%) | 64% (7/11; 35%–85%) | 60% (6/10; 31%–83%) | 58% (7/12; 32%–81%) | 64% (7/11; 35%–85%) |
| Chisel, told the kind of English | 58% (7/12; 32%–81%) | 73% (8/11; 43%–90%) | 64% (7/11; 35%–85%) | 60% (6/10; 31%–83%) | 58% (7/12; 32%–81%) | 64% (7/11; 35%–85%) |

### Catch rate on lightly edited AI writing, by the kind of English asked for

Higher is better.

| tool | Nigerian | Ghanaian | Kenyan | Indian | British | American |
|---|---:|---:|---:|---:|---:|---:|
| Chisel | 0% (0/12; 0%–24%) | 9% (1/11; 2%–38%) | 0% (0/11; 0%–26%) | 0% (0/10; 0%–28%) | 8% (1/12; 1%–35%) | 9% (1/11; 2%–38%) |
| Chisel, told the kind of English | 0% (0/12; 0%–24%) | 9% (1/11; 2%–38%) | 0% (0/11; 0%–26%) | 0% (0/10; 0%–28%) | 8% (1/12; 1%–35%) | 9% (1/11; 2%–38%) |

### Catch rate on raw AI writing, by model

| tool | claude-opus-5-5 | z-ai/glm-5.3:free | nvidia/nemotron-3-ultra-550b-a55b:free | prime-intellect/intellect-4:free |
|---|---:|---:|---:|---:|
| Chisel | 6% (1/18; 1%–26%) | 78% (14/18; 55%–91%) | 80% (12/15; 55%–93%) | 94% (15/16; 72%–99%) |
| Chisel, told the kind of English | 6% (1/18; 1%–26%) | 78% (14/18; 55%–91%) | 80% (12/15; 55%–93%) | 94% (15/16; 72%–99%) |

Not run (no key given): GPTZero, Pangram, Originality.ai, Copyleaks, ZeroGPT.

## What this does and does not show

- **Chisel raised no false alarms** on 73 Wikipedia passages. With 73 texts, that only shows the rate is probably under 5%. The question that matters most for Chisel, how it does on Nigerian, Ghanaian, Kenyan and Indian writing next to the detectors, has no answer yet: the news baseline and the detector keys are both missing.
- **The raw catch rate is mostly Markdown.** Chisel caught most raw answers from the free models, but 40 of its 41 catches were Markdown left in plain text (`**Headline**`). That is a fair catch for text pasted straight from a chat window, and the detectors see the same text. It says nothing about the writing itself.
- **On clean prose, Chisel catches almost nothing.** Once the light edit drops the Markdown, as pasting into a document does, Chisel caught 3 of 67 answers. Its rules find chatbot habits (puffery, "delve", leftover chat lines), and current models writing news, opinion pieces and letters do not show them. If the detectors catch most of these answers, **Chisel loses on catch rate by a wide margin.** That is still to be measured.
- **Signs tuned on one model do not carry over.** New signs written while reading the session's own answers (`scripts/sign-lab.mjs`) caught 44% of those answers and 8% of the other models' answers, with no false alarms on Wikipedia. The 44% was mostly fitting to one writer. Only answers from models that were not looked at count as evidence.
- **Some AI habits are ordinary in some kinds of English.** A free model asked for Nigerian news used the same newsroom idioms Nigerian reporters use ("fold our arms", "recalcitrant", "plying"). A sign built on such phrases would accuse the writers Chisel is meant to protect. Signs must pass the false alarm gate for every kind of English before they count.
- **No "beats" claim follows from this page.** It does not show that Chisel beats any detector. What it can show, once the detector runs and the news baseline are in, is how many people each tool accuses and how much AI writing each one misses. Chisel also explains every flag it raises.

To make this a real comparison, in this order:

1. Generate answers from other model families. Free: `npm install --no-save @extrafemi-ai/lodestone`, then `OPENROUTER_API_KEY=… node scripts/ai-corpus.mjs --only lodestone` (or `cairn run` a task that has the key, to keep it out of the shell). Paid models are optional: `ANTHROPIC_API_KEY=… OPENAI_API_KEY=… OPENAI_MODEL=… node scripts/ai-corpus.mjs`.
2. Finish the regional news download, then rerun.
3. Get GPTZero, Pangram and ZeroGPT keys. With `--per-group 30` and seven human groups, plus the 67 AI answers raw and edited, each tool reads about 340 texts, roughly 115,000 words. At Pangram's published rate that is about $60. Run `--dry-run` first: it prints the exact word count.
