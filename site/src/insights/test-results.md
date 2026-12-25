# What Chisel gets right, and what it misses | The test results in full, with the size of every sample and what was left out

Olorunfemi Obasa, MBA and Precious Olusegun, PhD

*Test results, measured on {{DATE}} with rule pack {{PACK}}. The scripts and the addresses of every text are in the [Chisel repository](https://github.com/obasaolorunfemi-ai/chisel), so anyone can run them again.*

---

## Summary

1. **It rarely marks people strongly.** On {{PASSAGES}} passages written by people before 2022, {{FLAGGED}} showed a strong sign. On Wikipedia alone it was {{WIKI_FLAGGED}} of {{WIKI_PASSAGES}}.
2. **It misses most edited AI writing.** It marked 41 of 69 untouched AI answers, almost all for leftover formatting, and 1 of 69 after a light edit.
3. **It has not been compared with the detectors.** We make no claim to beat any of them.

The first two results belong together. A tool that marks everything catches everything and accuses everyone. Chisel makes the opposite choice, and this page shows what that costs.

## Writing by people

All of this writing is from before ChatGPT, so none of it can be AI writing. Anything Chisel marks strongly here is a false alarm.

**Wikipedia.** {{WIKI_PASSAGES}} passages from featured articles, as they read before 2022: {{WIKI_WORDS}} words. {{WIKI_LINE}}

### Tested on {{KINDS}} kinds of English

News written by people before 2022, from each place. Words that are ordinary there never count as a strong sign once you say which English is yours.

{{TABLE}}

A long article is read as more than one passage, so there can be more passages than articles.

```chart
title: Most kinds of English show no strong sign, or very few
subtitle: Share of passages written before 2022 with any strong or unambiguous sign.
unit: % of passages
decimals: 1
source: Chisel, docs/varieties.md | https://github.com/obasaolorunfemi-ai/chisel/blob/main/docs/varieties.md
note: Samples are small. The American figure is one article of 20. A rate of 0 means probably under about 5%, not never.
data:
Wikipedia, {{WIKI_PASSAGES}} passages | {{WIKI_RATE}}
{{ROWS}}
```

### The limit for each rule

A rule may be strong only if it fires on no more than 2% of the passages for every kind of English. {{OVER}} Two rules were over the limit in earlier tests, on Ghanaian, British and Indian news. They were made weak on 21 December 2026.

## A word that people were already using

“Crucial” is on most lists of AI words. This is how often it was in the news before 2022.

```chart
title: “Crucial” is older than ChatGPT
subtitle: Share of news passages from before 2022 that use it.
unit: % of passages
decimals: 1
source: Chisel, docs/varieties.md | https://github.com/obasaolorunfemi-ai/chisel/blob/main/docs/varieties.md
data:
{{CRUCIAL}}
```

The same goes for the long dash. In the same news, 25% of American and 10% of Indian articles used three or more, at a rate of at least five for every 1,000 words. For the AI answers in our test it was 7%. That is why a dash is only ever a weak sign in Chisel. You can see [how old the listed words are](/words/), each with a sentence from before ChatGPT.

## Writing by AI

We gave 18 fixed prompts to four AI models: a news report, an opinion piece and a letter in each of six kinds of English. That gave 69 answers. Each was tested twice, once as written and once after a light edit that removed the formatting and swapped about fifteen listed words for plain ones.

```chart
title: Once the formatting is gone, Chisel catches almost no AI writing
subtitle: Share of 69 AI answers with a strong sign, by the kind of English the prompt asked for.
unit: % of AI answers marked
decimals: 0
series: As written | Lightly edited
source: Chisel benchmark, scripts/benchmark.mjs (23 December 2026) | https://github.com/obasaolorunfemi-ai/chisel/blob/main/docs/benchmark.md
data:
Nigerian | 58 | 0
Ghanaian | 67 | 0
Kenyan | 64 | 0
Indian | 64 | 0
British | 58 | 8
American | 45 | 0
```

Of the 41 answers it marked as written, 40 were marked only for formatting left in plain text, such as a headline wrapped in asterisks. That is a fair catch for text pasted straight from a chat window. It says nothing about the writing.

So a clean result from Chisel does not mean a person wrote the text. It means none of the listed signs were found.

## What was not tested

- **Email, letters and student essays.** Only news and encyclopedia prose were measured. Words such as “kindly” are more common in letters, so false alarms there may be higher.
- **Most of the world's English.** Only {{KINDS}} kinds have been measured so far.
- **The detectors.** The test is written to call GPTZero, Pangram and ZeroGPT on the same texts. No keys were used, so there are no results to show.
- **An independent view.** We built Chisel and we ran the test. 18 of the 69 AI answers were written in the same session that built the test.
- **An even sample.** The Internet Archive lists addresses in alphabetical order, so the news leans towards titles early in the alphabet, in the same way for every place.

## Run it yourself

The full method is in the [benchmark notes](https://github.com/obasaolorunfemi-ai/chisel/blob/main/docs/benchmark.md) and the [results by kind of English](https://github.com/obasaolorunfemi-ai/chisel/blob/main/docs/varieties.md). If you get a different answer, [tell us](https://github.com/obasaolorunfemi-ai/chisel/issues). How Chisel works is described in the [technical paper](/insights/chisel-technical-paper/).
