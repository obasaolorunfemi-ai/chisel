# False alarms by kind of English

**Status (2026-12-19): only the Wikipedia baseline is measured so far.** Article addresses for 19 news sources are pinned in `baseline/regional.json` (850 articles). The Internet Archive refused the downloads as too frequent, so no news text is on disk yet. Rerun `node scripts/regional-baseline.mjs`, which resumes and skips what it already has, then `node scripts/varieties.mjs --write docs/varieties.md`. The pack lists no measured kinds of English until then, so `variety` changes nothing yet.

Pack chisel-default 2026.12.15. Writing by people from before 2022. A passage is about 1,500 words; a news article is one passage. Limit for any one rule: 2% of passages.

| writing | passages | words | any strong sign | AI vocabulary strong | read as its own kind of English |
|---|---:|---:|---:|---:|---:|
| Wikipedia (reference prose) | 224 | 300,575 | 2.7% | 0.0% | n/a |

## Rules that fired as strong or unambiguous

| rule | wikipedia |
|---|---:|
| significance-stock | 1.3% |
| vague-attribution | 1.3% |

In brackets: the same passages read with their own kind of English. Bold: over the limit.

## How often each AI vocabulary word appears (share of passages)

| word | wikipedia |
|---|---:|
| crucial | 3.6 |
| valuable | 3.1 |
| enhancing | 2.7 |
| additionally | 3.1 |
| realm | 3.6 |

## Words ordinary in each kind of English

A word qualifies when it is in at least 3% of that kind of English's passages and at least twice as common there as in American and British news.


## How the writing was chosen

Wikipedia: pinned revisions of featured articles from before 2022 (`baseline/wikipedia.json`). News: articles captured by the Internet Archive between 2018 and 2021, up to 25 from each of two to four papers per kind of English (`baseline/regional.json`). Only the addresses are kept. The Archive lists a site's addresses in alphabetical order, so a sample leans towards titles early in the alphabet, the same way for every kind of English. News is one kind of writing: business email and formal letters, where words such as "kindly" and "delve" are most common, are not measured.
