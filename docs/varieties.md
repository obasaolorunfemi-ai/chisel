# False alarms by kind of English

Pack chisel-default 2026.12.21. Writing by people from before 2022. A passage is about 1,500 words; a news article is one passage. Limit for any one rule: 2% of passages.

| writing | passages | words | any strong sign | AI vocabulary strong | read as its own kind of English |
|---|---:|---:|---:|---:|---:|
| Wikipedia (reference prose) | 224 | 300,575 | 2.7% | 0.0% | n/a |
| American English | 20 | 13,836 | 5.0% | 5.0% | n/a |
| British English | 49 | 29,519 | 4.1% | 0.0% | n/a |
| Ghanaian English | 73 | 41,423 | 4.1% | 0.0% | 4.1% any, 0.0% vocabulary |
| Indian English | 62 | 41,848 | 6.5% | 0.0% | 6.5% any, 0.0% vocabulary |
| Kenyan English | 65 | 31,136 | 1.5% | 0.0% | n/a |
| Nigerian English | 92 | 51,135 | 4.3% | 0.0% | n/a |

## Rules that fired as strong or unambiguous

| rule | wikipedia | american | british | ghanaian | indian | kenyan | nigerian |
|---|---:|---:|---:|---:|---:|---:|---:|
| challenges-outline | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 1.1% |
| chat-leftover | 0.0% | 0.0% | 0.0% | 0.0% | 1.6% | 0.0% | 1.1% |
| sentence-initial-additionally | 0.0% | **5.0%** | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |
| significance-stock | 1.3% | 0.0% | 0.0% | **4.1%** | 1.6% | 0.0% | 0.0% |
| sycophantic-opener | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | 1.1% |
| vague-attribution | 1.3% | 0.0% | **4.1%** | 0.0% | **3.2%** | 1.5% | 1.1% |
| vocab-2023 | 0.0% | **5.0%** | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |
| vocab-2024 | 0.0% | **5.0%** | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% |

In brackets: the same passages read with their own kind of English. Bold: over the limit.

## How often each AI vocabulary word appears (share of passages)

| word | wikipedia | american | british | ghanaian | indian | kenyan | nigerian |
|---|---:|---:|---:|---:|---:|---:|---:|
| intricate | 0.4 | 5.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| bolstered | 0.4 | 0.0 | 2.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| vibrant | 0.0 | 0.0 | 0.0 | 2.7 | 1.6 | 0.0 | 1.1 |
| pivotal | 1.8 | 5.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| crucial | 3.6 | 0.0 | 4.1 | 4.1 | 4.8 | 1.5 | 3.3 |
| valuable | 3.1 | 0.0 | 0.0 | 2.7 | 0.0 | 0.0 | 1.1 |
| bolster | 0.0 | 5.0 | 0.0 | 0.0 | 3.2 | 0.0 | 0.0 |
| enhance | 1.3 | 0.0 | 0.0 | 8.2 | 0.0 | 0.0 | 0.0 |
| enhancing | 2.7 | 0.0 | 2.0 | 0.0 | 1.6 | 0.0 | 0.0 |
| foster | 0.9 | 0.0 | 2.0 | 1.4 | 1.6 | 0.0 | 1.1 |
| highlighting | 0.4 | 0.0 | 0.0 | 0.0 | 4.8 | 0.0 | 0.0 |
| additionally | 3.1 | 5.0 | 0.0 | 2.7 | 1.6 | 0.0 | 0.0 |
| robust | 1.8 | 5.0 | 2.0 | 0.0 | 3.2 | 3.1 | 5.4 |
| seamless | 0.0 | 0.0 | 0.0 | 1.4 | 3.2 | 0.0 | 0.0 |
| seamlessly | 0.0 | 5.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| transformative | 0.0 | 0.0 | 0.0 | 2.7 | 0.0 | 0.0 | 1.1 |
| empower | 0.0 | 0.0 | 0.0 | 2.7 | 0.0 | 0.0 | 2.2 |
| realm | 3.6 | 0.0 | 0.0 | 0.0 | 1.6 | 0.0 | 0.0 |
| poised | 0.0 | 0.0 | 2.0 | 0.0 | 0.0 | 0.0 | 1.1 |

## Words ordinary in each kind of English

A word qualifies when it is in at least 3% of that kind of English's passages and at least twice as common there as in American and British news.

- ghanaian: enhance
- indian: highlighting
- kenyan: none
- nigerian: none

## How the writing was chosen

Wikipedia: pinned revisions of featured articles from before 2022 (`baseline/wikipedia.json`). News: articles captured by the Internet Archive between 2018 and 2021, up to 25 from each of two to four papers per kind of English (`baseline/regional.json`). Only the addresses are kept. The Archive lists a site's addresses in alphabetical order, so a sample leans towards titles early in the alphabet, the same way for every kind of English. News is one kind of writing: business email and formal letters, where words such as "kindly" and "delve" are most common, are not measured.
