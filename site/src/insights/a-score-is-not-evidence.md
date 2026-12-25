# A score is not evidence | What AI writing detectors get wrong, and what a linter can do instead

Olorunfemi Obasa, MBA and Precious Olusegun, PhD

*Essay, 23 December 2026, revised 25 December 2026 with more evidence on research sold to AI companies. Published at [Extrafemi Research](https://research.extrafemi.com/read/a-score-is-not-evidence) and on the [Chisel site](https://chisel.extrafemi.com/insights/a-score-is-not-evidence/). The data behind every chart is in the [Chisel repository](https://github.com/obasaolorunfemi-ai/chisel) and can be rerun.*

---

## Summary

AI writing detectors answer the question "did a machine write this?" with a number, and people are being judged on that number alone. Students have been failed, novelists turned away, prize winners accused in public and freelance writers cut off from work. The first well known cases came in 2023. In December 2026 the same pattern reached Pangram, the detector that has done best in independent tests and the one behind many recent public accusations.

This essay sets out three findings.

1. **A score cannot be checked.** The person accused gets a percentage, not a reason. They have nothing to point at and nothing to rebut. A better detector does not fix this: it makes wrong flags rarer and harder to argue with.
2. **"Human writing" usually means American writing.** About half the web text behind the models is hosted in the United States, and over 89% of it is English. The chatbot's polite register was then tuned in part by low paid workers in Africa. A detector that learns "human" from the first and "AI" from the second will point at writers from the global south. In news written before ChatGPT, words that guides call signs of AI, such as "crucial", "robust" and "enhance", are ordinary in Nigerian, Ghanaian and Indian papers.
3. **The market profits from the fear on both sides.** Some companies sell a detector and a "humanizer" that rewrites text to get past detectors. The honest writer pays in both directions.

The essay then describes Chisel, an open source linter that takes the other side of the trade. It gives no score. Every finding quotes the words, names the rule and says why. The writer can say which kind of English they write. Chisel catches far less AI writing than detectors claim to, and it says so. Its claim is narrower: its findings can be checked, and a score cannot.

## The record so far

Since 2023, detectors, and teachers using chatbots as detectors, have wrongly flagged students, novelists, academics, prize winners, freelance writers and whole kinds of English. The timeline below runs from 2023 on the left to now on the right; it moves on by itself, or you can scroll it sideways. Each entry was reported by a news outlet, a university or a researcher, and links to that report. Red marks a person or group wrongly flagged, blue a test of the tools, and green a step taken afterwards by a maker or a university.

```timeline
22 Dec 2026 | response | Pangram | Pangram's own guide to AI words | Its words "do not appear in human text", it said. After the list spread on X and XDA quoted it, the line was softened and the post marked outdated. | Changed without saying what it said before | Wayback Machine, before and after | https://web.archive.org/web/2026*/https://www.pangram.com/blog/comprehensive-guide-to-spotting-ai-writing-patterns
21 Dec 2026 | test | Pangram | A human written article | Changing one year in the text moved its AI score from 74.66% to 13.61%. The same article scored 73.11% on Pangram 4.0 and 55.80% on 4.1. | The score moved; the words had not | XDA Developers | https://www.xda-developers.com/spent-three-months-investigating-pangram-building-own-ai-detector/
14 Dec 2026 | case | Pangram | A Caine Prize winner, a debut novelist and a New York Times columnist | Scores posted online led to public accusations, near daily by AFP's count. | The Caine Prize committee found the story was its author's own | AFP via phys.org | https://phys.org/news/2026-12-ai-detector-pangram-scandals-roil.html
Dec 2026 | case | Pangram | Academics' own published work | Scholars said Pangram marked their writing as AI, including a poem it scored 100%. | | The Chronicle of Higher Education | https://www.chronicle.com/article/should-academics-trust-pangram
Dec 2026 | case | Pangram | A novelist seeking an agent | An agent ran her sample chapters through Pangram without asking her. | Turned down | Fast Company | https://www.fastcompany.com/91651662/what-can-you-do-if-youre-falsely-accused-of-using-ai-this-writers-story-is-a-warning
5 Dec 2026 | case | Pangram | Eric S. Raymond, programmer | LessWrong's Pangram filter rejected a post he says he wrote himself. | Pangram's chief executive replied "Hey sorry" and blamed two bullet points | Max Spero on X | https://x.com/max_spero_/status/2129232193436143847
3 Sep 2026 | case | Pangram | A master's student and their supervisor's own paper | A supervisor's Pangram check scored a thesis chapter high, despite months of notes. The student ran the supervisor's own published paper through Pangram; it scored higher. | The supervisor asked where the PDF came from | The Daily Dot, on a Reddit post | https://dailydot.com/student-accused-of-using-ai-turns-the-tables-on-professors-own-paper
31 Oct 2026 | case | Several | People flagged by detectors | People flagged were rarely shown why. One maker said short texts are where its tool goes wrong. | | NPR | https://www.npr.org/2026/10/31/nx-s1-5963520/ai-writing-detectors-pangram
22 Jun 2026 | case | A detector | Jamir Nazir, Commonwealth Short Story Prize winner | His story was reported to have scored 100% AI. | Found not to have used AI; the win was upheld | The Blog Herald | https://blogherald.com/blogging-news/n-a-commonwealth-short-story-prize-winner-was-accused-of-using-ai-to-write-his-entry-and-the-prize-committee-still-hasnt-said-whether-that-changes-the-win/
26 May 2026 | test | Five detectors | Ten articles written before ChatGPT | Pangram scored all ten at 0%. ZeroGPT scored one obituary at 76%; Sidekicker.ai scored every article 71% to 100%. | | The Authors Guild | https://authorsguild.org/news/can-ai-detectors-be-trusted/
May 2026 | response | Pangram | A journalist's 50 word excerpt | Pangram flagged a human excerpt as AI. | Co-founder Max Spero acknowledged the false flag and blamed the short length | Wikipedia, citing The Atlantic | https://en.wikipedia.org/wiki/Pangram_(AI_detector)
11 Feb 2026 | case | Turnitin | Orion Newby, Adelphi University | Turnitin called his essay wholly AI. | A New York judge ordered the finding reversed and his record cleared | Plagiarism Today | https://www.plagiarismtoday.com/2026/02/11/adelphi-student-wins-ai-plagiarism-lawsuit/
Oct 2025 | case | Turnitin | Students at Australian Catholic University | A nursing student's results were withheld while she was investigated. The university logged about 6,000 misconduct cases in 2024. | Cleared after six months | RNZ, from ABC News | https://www.rnz.co.nz/news/world/575416/university-wrongly-accuses-students-of-using-artificial-intelligence-to-cheat
Oct 2024 | case | An AI detector | Moira Olmsted, Central Methodist University | Her assignment was flagged. She is autistic and says she writes in a formulaic way. | | Bloomberg | https://news.bloomberglaw.com/private-equity/ai-detection-tools-are-falsely-accusing-students-of-cheating
Sep 2024 | test | Several | US teenagers | About 10% of teens said their work had been wrongly flagged as AI: 20% of Black teens, 10% of Latino teens and 7% of white teens. | | Education Week, on Common Sense Media | https://www.edweek.org/technology/black-students-are-more-likely-to-be-falsely-accused-of-using-ai-to-cheat/2024/09
Jun 2024 | case | Originality.ai | Freelance writers | A writer was suspended by a writing platform after a flag; a copywriter reported losing 90% of his income. | Work lost | Gizmodo | https://gizmodo.com/ai-detectors-inaccurate-freelance-writers-fired-1851529820
Apr 2024 | case | Public opinion | Nigerian English | After an investor said "delve" gives ChatGPT away, Nigerians replied that it is ordinary in the formal English they were taught. | | BusinessDay | https://businessday.ng/technology/article/online-uproar-over-nigerian-english-flagged-as-chatgpt-ish/
Feb 2024 | case | Turnitin | Marley Stevens, University of North Georgia | She says she used Grammarly only for spelling and punctuation. | A zero and academic probation | FOX 5 Atlanta | https://www.fox5atlanta.com/news/grammarly-use-puts-ung-student-on-academic-probation-amid-plagiarism-allegations
16 Aug 2023 | response | Turnitin | Vanderbilt University's students | Vanderbilt estimated about 750 of its 75,000 papers a year could be wrongly flagged. | The university turned the detector off | Vanderbilt University | https://www.vanderbilt.edu/brightspace/2023/08/16/guidance-on-ai-detection-and-why-were-disabling-turnitins-ai-detector/
25 Jul 2023 | response | OpenAI's classifier | Human writing in general | It caught 26% of AI text and flagged 9% of human text. | OpenAI withdrew its own detector | TechCrunch | https://techcrunch.com/2023/07/25/openai-scuttles-ai-written-text-detector-over-low-rate-of-accuracy/
May 2023 | case | ChatGPT, asked if it wrote them | Students at a Texas university | An instructor held back a class's grades. | Several students were cleared; the university said none failed | NBC News | https://www.nbcnews.com/tech/chatgpt-texas-college-instructor-backlash-rcna84888
May 2023 | test | Seven detectors | Essays by second language writers | The detectors called 61% of the essays AI, while judging essays by American eighth graders almost perfectly. | | Stanford HAI | https://hai.stanford.edu/news/ai-detectors-biased-against-non-native-english-writers
```

Other cases have been reported, among them two CBC Literary Prize winners and a James Patterson novel in December 2026. They are left out because they could not be confirmed from a primary report.

## Pangram's guide to AI words

Pangram's [Comprehensive Guide to Spotting AI Writing Patterns](https://www.pangram.com/blog/comprehensive-guide-to-spotting-ai-writing-patterns), written by its chief technology officer Bradley Emi in April 2025, lists words such as delve, tapestry, testament, underscores, showcasing, intricate, multifaceted, pivotal and realm, and phrases such as "crucial role" and "it's important to note". For twenty months it introduced them as words that "do not appear in human text", and told readers that an AI detection tool, linked to Pangram's own, could find them. The guide has five problems.

- **No method.** It names no body of human writing, no frequency ratio and no sample size. A reader cannot tell how much less often humans use these words, or which humans were counted.
- **One list for every writer.** The guide does not mention Nigerian, Ghanaian, Kenyan, Indian or any other kind of English, or writers whose first language is not English. Word frequencies differ between kinds of English, as the next chart shows.
- **Style markers that point one way.** It lists American spelling and the Oxford comma as signs of AI. It says nothing about the British, Commonwealth and African writers whose ordinary spelling and punctuation sit on the other side.
- **It said humans never use these words.** Taken at its word, any person who writes "crucial" or "robust" writes like a machine. The 2024 dispute over "delve" showed how lists like this get used, and a 2026 paper by the linguist [Kingsley Ugwuanyi](https://arxiv.org/abs/2607.28528) uses it to ask whose English the tools treat as standard.
- **A sales link, but no stated tie to the product.** The guide sent readers to Pangram's detector without saying whether the detector uses these words. A reader is left to assume that the list and the score are related.

### Changed only after it spread

The wording stood from April 2025 until December 2026, when the list was shared widely on X. On 21 December [XDA Developers](https://www.xda-developers.com/spent-three-months-investigating-pangram-building-own-ai-detector/) quoted the sentence in its investigation. The Internet Archive holds the page as it stood [at 00:56 UTC on 22 December](https://web.archive.org/web/20261222005655/https://www.pangram.com/blog/comprehensive-guide-to-spotting-ai-writing-patterns), still unchanged. By its [next copy, at 17:27 UTC the same day](https://web.archive.org/web/20261222172746/https://www.pangram.com/blog/comprehensive-guide-to-spotting-ai-writing-patterns), three things had changed:

1. "do not appear in human text" became "do not appear as frequently in human text".
2. The sentence sending readers to an AI detection tool was gone.
3. A note at the top called the post "now outdated" and pointed to newer research. By [19:21 UTC](https://web.archive.org/web/20261222192107/https://www.pangram.com/blog/comprehensive-guide-to-spotting-ai-writing-patterns) it also said that "some phrasing and clarity changes" had been made.

```compare
size: 1279 640
Before | /insights/pangram-guide-before.jpg | Pangram's guide as archived at 00:56 UTC on 22 December 2026. The list is introduced as words "that do not appear in human text", followed by a sentence sending readers to an AI detection tool.
After | /insights/pangram-guide-after.jpg | The same page as archived at 19:21 UTC on 22 December 2026. A note calls the post outdated, the line now reads "do not appear as frequently in human text", and the sentence about the detection tool is gone.
mark: Before | 1 | 816,389,130,24 284,419,96,24
mark: Before | 2 | 380,419,550,24 284,449,182,24
mark: After | 1 | 926,531,24,24 284,561,82,24
mark: After | 3 | 282,268,716,116
key: 1 | "do not appear in human text" became "do not appear **as frequently** in human text".
key: 2 | The sentence sending readers to an AI detection tool, linked to Pangram's own, was removed.
key: 3 | A note was added at the top calling the post "now outdated".
link: Before: archived copy, 00:56 UTC | https://web.archive.org/web/20261222005655/https://www.pangram.com/blog/comprehensive-guide-to-spotting-ai-writing-patterns
link: After: archived copy, 19:21 UTC | https://web.archive.org/web/20261222192107/https://www.pangram.com/blog/comprehensive-guide-to-spotting-ai-writing-patterns
link: The page as it is now | https://www.pangram.com/blog/comprehensive-guide-to-spotting-ai-writing-patterns
caption: Pangram's guide before and after 22 December 2026, from the Internet Archive's copies at 00:56 and 19:21 UTC. The numbered boxes mark what changed. Hover or focus to pause.
```

The new wording is closer to what a word count can show. But the note does not say what the page claimed before, so a reader arriving now sees the softer claim and no record of the stronger one. The guide also points to a newer page, [9 Signs of AI Writing](https://www.pangram.com/signs-of-ai-writing). The companion post, [Introducing Pangram's AI Phrases](https://www.pangram.com/blog/pangram-ai-phrases), returned a 404 error on 23 December 2026.

How ordinary are the words on such lists? The table below counts how many news articles from before 2022 use each word at least once, by kind of English. None of this writing can be AI writing.

| Word | Nigerian | Ghanaian | Kenyan | Indian | British | American |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| crucial | 3.3% | 4.1% | 1.5% | 4.8% | 4.1% | 0.0% |
| robust | 5.4% | 0.0% | 3.1% | 3.2% | 2.0% | 5.0% |
| enhance | 0.0% | 8.2% | 0.0% | 0.0% | 0.0% | 0.0% |
| highlighting | 0.0% | 0.0% | 0.0% | 4.8% | 0.0% | 0.0% |
| vibrant | 1.1% | 2.7% | 0.0% | 1.6% | 0.0% | 0.0% |
| empower | 2.2% | 2.7% | 0.0% | 0.0% | 0.0% | 0.0% |
| transformative | 1.1% | 2.7% | 0.0% | 0.0% | 0.0% | 0.0% |
| seamless | 0.0% | 1.4% | 0.0% | 3.2% | 0.0% | 0.0% |

Articles: Nigerian 92, Ghanaian 73, Kenyan 65, Indian 62, British 49, American 20, from 2018 to 2021. Source: [Chisel, docs/varieties.md](https://github.com/obasaolorunfemi-ai/chisel/blob/main/docs/varieties.md).

"Crucial" appears in more Ghanaian and Indian articles than American ones. "Enhance" appears in 8.2% of Ghanaian articles and in none of the 69 British and American ones. A list built from American writing would count these as signs of AI. They are signs of Ghana and India.

## The Pangram detector

Pangram is not a careless product, and this essay should not be read as saying it is. In the [Authors Guild's test](https://authorsguild.org/news/can-ai-detectors-be-trusted/) of five detectors on ten articles written before ChatGPT, Pangram scored every one at 0% AI, the best result of the five. A University of Chicago study by [Brian Jabarian and Alex Imas](https://www.nber.org/papers/w34223) reported near zero error rates for it on their texts. Its co-founder and chief executive, Max Spero, has asked users not to treat it as infallible.

He has also apologised for a false flag, in public, on the day it was raised. On 5 December 2026 the programmer Eric S. Raymond, author of *The Cathedral and the Bazaar*, posted that LessWrong, which uses Pangram as a filter, had rejected a post he said he wrote himself. Spero [replied](https://x.com/max_spero_/status/2129232193436143847): "Hey sorry", probably a case of Pangram "seeing some AI signals in the bullet points and overestimating the amount of AI in the doc", and said the company would look into it. The same day he posted that people should [not pretend Pangram is infallible](https://techcrunch.com/2026/12/06/pangram-ceo-says-we-should-not-pretend-its-ai-detector-is-infallible/), and that "errors can happen". The apology is to his credit. It also shows who gets one. Raymond's post had hundreds of thousands of views, and the company's chief executive answered it in public the same day. One reply asked whether "hey sorry" would be enough if the flag had ended someone's career. A student flagged in a misconduct case has no such audience, and the score in their file does not come with an apology.

```chart
title: On ten human articles, the worst score each detector gave ran from 0% to 100% AI
subtitle: The highest AI score each detector gave to any of ten Authors Guild articles published in 2022 or earlier. Every article was written by a person.
unit: % AI, highest score of ten
decimals: 0
source: The Authors Guild, Can AI Detectors Be Trusted? (May 2026) | https://authorsguild.org/news/can-ai-detectors-be-trusted/
note: Ten articles is a small test. Pangram's 0% here does not mean it never errs; see the cases above.
data:
*Pangram | 0
Originality.ai | 1
Grammarly | 9
ZeroGPT | 76
Sidekicker.ai | 100
```

Its problems come from what a score is.

**The score moves when the meaning does not.** Adam Conway of XDA Developers spent three months testing Pangram ([21 December 2026](https://www.xda-developers.com/spent-three-months-investigating-pangram-building-own-ai-detector/)). In his scans, changing the year in one passage from 2026 to 2019 dropped its AI score from 74.66% to 13.61%. An article about AT&T scored 73.11% on Pangram 4.0 and 55.80% on Pangram 4.1: the text was the same and the model had changed. Fixing a typo, switching to curly apostrophes and pasting the text again also moved scores. Pangram called the year case "token flipping" and declined further comment. A writer cannot defend against a judgment that changes when a date changes.

**The headline rate is one of several.** Pangram advertises a false alarm rate of 1 in 10,000 texts. XDA found other figures in Pangram's own material, and other detectors publish rates far higher.

```chart
title: Published false alarm rates run from 1 to 900 in every 10,000 human texts
subtitle: False alarm rates claimed by detector makers or reported from their own figures, expressed per 10,000 human written texts.
unit: false alarms per 10,000 human texts
decimals: 1
source: Pangram, as reported by XDA Developers (December 2026) | https://www.xda-developers.com/spent-three-months-investigating-pangram-building-own-ai-detector/
source: Vanderbilt University on Turnitin's launch claim (August 2023) | https://www.vanderbilt.edu/brightspace/2023/08/16/guidance-on-ai-detection-and-why-were-disabling-turnitins-ai-detector/
source: Gizmodo on Originality.ai's stated rate (June 2024) | https://gizmodo.com/ai-detectors-inaccurate-freelance-writers-fired-1851529820
source: TechCrunch on OpenAI's classifier (July 2023) | https://techcrunch.com/2023/07/25/openai-scuttles-ai-written-text-detector-over-low-rate-of-accuracy/
note: These rates were measured by different people on different texts and are not directly comparable. A rate is an average: it says nothing about which writers bear the errors.
data:
*Pangram, advertised | 1
Pangram, academic writing (12 in 62,971) | 1.9
Pangram 3.3.2, an earlier model | 5.4
Turnitin, claimed at launch | 100
Originality.ai, stated | 280
OpenAI's classifier, withdrawn | 900
```

**The score travels without its caveats.** AFP found Pangram screenshots behind near daily accusations on social media ([14 December 2026](https://phys.org/news/2026-12-ai-detector-pangram-scandals-roil.html)). In each case the number reached the public, and whatever caution came with it did not.

## Problems every AI detector shares

The failures above are not bugs in one product. They follow from answering "was this written by AI?" with a number.

1. **No reason is given.** A detector returns a percentage or a label. The accused writer has nothing to examine and nothing to rebut. They can only say "I wrote it", which is what a cheat would also say.
2. **Small rates become many people.** A false alarm rate is a share of honest writers. When Turnitin claimed a 1% rate at launch, Vanderbilt worked out that about 750 of its 75,000 papers a year could be wrongly flagged, and [turned the detector off](https://www.vanderbilt.edu/brightspace/2023/08/16/guidance-on-ai-detection-and-why-were-disabling-turnitins-ai-detector/). Even 1 in 10,000 is hundreds of people across a country's essays.
3. **The errors fall on some writers more than others.** Stanford researchers found seven detectors called [61% of essays by second language writers AI](https://arxiv.org/abs/2304.02819), while judging American students' essays almost perfectly. Writing with a narrower vocabulary and plainer sentences looks predictable, and predictable is what detectors call AI.
4. **The habits may be borrowed from the writers being accused.** One account of why models overuse "delve" is that their answers were rated by low paid workers in Nigeria and elsewhere in Africa, whose ordinary English shaped what the models learned to prefer ([Simon Willison on The Guardian's report](https://simonwillison.net/2024/Apr/18/delve/)). [Researchers at COLING 2025](https://arxiv.org/abs/2412.11385) traced 21 overused words and found that training on human ratings may play a part. If that is right, a tool trained to spot these habits is trained to spot those workers' English.
5. **Evasion is cheap.** The same Stanford study found that asking a model to vary its language let AI text past the detectors. A detector mostly catches people who did not try to hide, and misses those who did.
6. **The judge changes without notice.** A new model version can change a verdict on the same text, as XDA found between Pangram 4.0 and 4.1. A result from last month may not hold this month.
7. **The makers set the limits on testing.** OpenAI [withdrew its own classifier](https://techcrunch.com/2023/07/25/openai-scuttles-ai-written-text-detector-over-low-rate-of-accuracy/) in July 2023. Commercial detectors publish their own rates, and some restrict who may check them: Originality.ai's terms forbid publishing benchmark results without written consent, and GPTZero reports that Copyleaks blocked its account for running evaluations.

```chart
title: One in five Black teenagers said their work had been wrongly flagged as AI
subtitle: Share of US teenagers who said a teacher had wrongly flagged their schoolwork as AI written, by race, 2024.
unit: % of teens
decimals: 0
source: Common Sense Media, reported by Education Week (September 2024) | https://www.edweek.org/technology/black-students-are-more-likely-to-be-falsely-accused-of-using-ai-to-cheat/2024/09
note: A survey of 1,045 parents and one teenage child of each. Self reported.
data:
*Black teens | 20
Latino teens | 10
All teens | 10
White teens | 7
```

## Even the best detector

Pangram did best in the Authors Guild's test, it has the lowest published false alarm rate, and it is the tool behind many of the public accusations above. That is not a contradiction. It shows the problem is the idea, not one vendor.

**Ten clean results prove little.** When a test finds no errors in some number of tries, the real error rate could still be as high as about three divided by that number. Statisticians call this the [rule of three](https://en.wikipedia.org/wiki/Rule_of_three_(statistics)). Pangram's 0% on ten articles is consistent with a false alarm rate as high as 30%. To show a rate of 1 in 10,000 the same way, a tester would need about 30,000 human texts with no false alarms. Pangram's own figure of 12 in 62,971 is a test of that size, but it was run by the maker, on texts the maker chose.

**Whether a flag means anything depends on a rate nobody publishes for you.** Imagine 10,000 students, of whom 500 used AI, and a detector that catches 90% of them. How many of the students it flags wrote the work themselves depends on the false alarm rate:

```chart
title: With the same detector skill, the share of flagged students who are innocent runs from almost none to two in three
subtitle: Of the students a detector flags, the share who wrote the work themselves. A worked example: 10,000 students, 500 of whom used AI, and a detector that catches 90% of them. Only the false alarm rate changes.
unit: % of flagged students who are innocent
decimals: 1
source: Worked example by the author; false alarm rates from the chart above
note: At Pangram's advertised rate almost every flag in this example is correct. The rate a given writer faces, though, is the rate for their kind of writing, and that is rarely published.
data:
*Pangram, advertised (1 in 10,000) | 0.2
Pangram, academic writing (12 in 62,971) | 0.4
Turnitin, claimed at launch (1 in 100) | 17.4
Originality.ai, stated (2.8 in 100) | 37.2
OpenAI's classifier (9 in 100) | 65.5
```

A detector's rate is an average over the texts it was tested on. It says nothing about the rate for one group of writers. The best known test by group, the Stanford study, found seven detectors calling 61% of second language essays AI while judging American essays almost perfectly. Pangram was not one of the seven, and no one has published its rate for Nigerian, Ghanaian or Indian English, for second language writers, or for text polished with a tool like Grammarly. An accused student cannot tell which rate applies to them.

**A better reputation makes a score harder to question.** In the thesis case, the student ran their supervisor's own published paper through Pangram and it scored higher than the chapter. The supervisor questioned where the PDF came from, not the score. AFP found Pangram screenshots behind near daily accusations on social media. The more a tool is trusted, the more its number is treated as the end of the question, and the less anyone asks for a reason it cannot give.

So a better detector makes wrong flags rarer. It does not make a wrong flag any easier to answer when one falls on you, and its reputation makes it harder.

## Whose English the machines learned

A detector has to learn two things: what human writing looks like, and what machine writing looks like. Both lessons come from data, and the data has an address.

### The human side: mostly American web text

Large language models are trained first on text scraped from the web. The best documented example is C4, the cleaned Common Crawl corpus used to train Google's T5 and many later models. When [Dodge and colleagues](https://arxiv.org/abs/2104.08758) traced where its pages are hosted, 51.3% were in the United States. For every 100 pages hosted in the US there were 3.4 in India, 0.1 in the Philippines, 0.06 in Pakistan and 0.03 in Nigeria.

```chart
title: Half of C4's web pages are hosted in the United States
subtitle: Pages in the C4 training corpus hosted in each country, for every 100 hosted in the United States. By IP location of the host.
unit: pages per 100 US pages
decimals: 2
source: Dodge et al., Documenting Large Webtext Corpora, EMNLP 2021 | https://arxiv.org/abs/2104.08758
note: Hosting is not authorship: a Nigerian paper can sit on a US server. The study reports these countries only as ratios to the United States; the full breakdown is in its appendix.
data:
*United States | 100
India | 3.4
Philippines | 0.1
Pakistan | 0.06
Nigeria | 0.03
```

The same study found that C4's word blocklist removed text in African American English and Hispanic aligned English at what the authors call "substantially higher rates": 42% and 32% of the documents in those dialects. Cleaning the data made it narrower as well as cleaner.

The models themselves are mostly English. OpenAI reported that [GPT-3's training data](https://arxiv.org/abs/2005.14165) was 93% English by word count. Meta reported that [Llama 2's pretraining data](https://arxiv.org/abs/2307.09288) was 89.7% English, and warned that the model "will perform best for English-language use cases".

```chart
title: Nine words in ten that the models learned from are English
subtitle: Share of training data in English, as reported by the model makers.
unit: % of training data
decimals: 1
source: Brown et al., GPT-3, section 3.3 | https://arxiv.org/abs/2005.14165
source: Touvron et al., Llama 2, table 10 | https://arxiv.org/abs/2307.09288
note: GPT-3 is measured by word count, Llama 2 by documents identified as English. Neither paper says which kinds of English.
data:
GPT-3 (2020) | 93
Llama 2 (2023) | 89.7
```

None of these papers say which English. But a corpus that is half American by hosting, and filtered in ways that remove minority dialects, will treat American written English as the normal case.

### The machine side: a voice tuned in the global south

A model trained on the web is not yet a chatbot. To make it answer politely, companies pay people to write model answers and rate its replies, a step called reinforcement learning from human feedback. Much of that work is outsourced. [TIME reported in January 2023](https://time.com/6247678/openai-chatgpt-kenya-workers/) that OpenAI used workers in Kenya, through the contractor Sama, who took home between about $1.32 and $2 an hour. The BBC has followed the same workforce since: Kenyan data labellers who built [safety filters for a chatbot](https://www.bbc.co.uk/news/av/world-africa-66514287) described the toll of the work in August 2023, and in April 2026 Meta ended a contract with Sama, a company it used [to train AI](https://www.bbc.co.uk/news/articles/c5y7yvgy0w6o), putting 1,108 Kenyan jobs at risk.

In April 2024 Alex Hern of [The Guardian](https://www.theguardian.com/technology/2024/apr/16/techscape-ai-gadgest-humane-ai-pin-chatgpt) put the pieces together. "Delve", the word that had become a joke about ChatGPT, is far more common in Nigerian business English than in British or American English. If the people writing and rating the model's answers wrote that way, the model would learn to as well. His conclusion: if AI writing sounds like African English, then African English will sound like AI writing. This is a hypothesis, not a measured result: no model maker has published who rated its answers or how they wrote. But it fits what Chisel measured in news written before ChatGPT, shown in the word table above: "enhance" in 8.2% of Ghanaian articles and in none of the British or American ones.

### The academic side: research sold for training

Academic writing is in the training data too, and much of it was sold. The clearest evidence is in the publishers' own reports.

Informa owns Taylor & Francis and Routledge. Its [report for the first half of 2024](https://www.informa.com/globalassets/documents/investor-relations/2024/informa-2024-half-year-results.pdf) says it signed agreements that give AI companies access to its archive "to help train and improve the relevance of outputs from Large Language Models". It expected more than $75 million from them that year. The first deal was with Microsoft. [Inside Higher Ed](https://www.insidehighered.com/news/faculty-issues/research/2024/07/29/taylor-francis-ai-deal-sets-worrying-precedent) reported a first payment of $10 million and described access across nearly 3,000 academic journals.

```chart
title: Two academic publishers have reported tens of millions a year from AI
subtitle: Revenue from AI companies, as each publisher reported it, in millions of US dollars.
unit: US$ million
decimals: 0
source: Informa, 2024 half year results (July 2024) | https://www.informa.com/globalassets/documents/investor-relations/2024/informa-2024-half-year-results.pdf
source: Wiley, fourth quarter and fiscal year 2024 results (June 2024) | https://newsroom.wiley.com/press-releases/press-release-details/2024/Wiley-Reports-Fourth-Quarter-and-Fiscal-Year-2024-Results/default.aspx
source: Data Licensing News on Wiley's fiscal 2026 results (November 2026) | https://datalicensingnews.com/news/wiley-49-million-fiscal-2026-ai-revenue/
note: Taylor & Francis's figure is Informa's forecast for calendar 2024, stated as "$75m+". Wiley's fiscal years end in April. Its 2024 figure is one project; its 2026 figure is all AI revenue, which it does not break down by buyer or use.
data:
*Taylor & Francis (Informa), 2024, expected | 75
Wiley, fiscal 2026 | 49
Wiley, fiscal 2024, one project | 23
```

| Publisher | What was licensed | What is known about the money | What authors were told |
| --- | --- | --- | --- |
| [Taylor & Francis](https://www.informa.com/globalassets/documents/investor-relations/2024/informa-2024-half-year-results.pdf) | Archive content, to help train language models | $10 million first payment from Microsoft; over $75 million expected in 2024 | Authors told [The Bookseller](https://thebookseller.com/news/academic-authors-shocked-after-taylor--francis-sells-access-to-their-research-to-microsoft-ai) they had not been told and could not opt out. Informa says the deals bring authors royalties |
| [Johns Hopkins University Press](https://www.thebanner.com/education/higher-education/johns-hopkins-press-artificial-intelligence-ai-llm-QKOMZUWMNBC4NLF63TNLPQHD2Q/) | Some journal content, already under contract by July 2025; books to follow | Under $100 expected for each book, for each licence | Book authors were given until August 2025 to opt out |
| [Wiley](https://datalicensingnews.com/news/wiley-49-million-fiscal-2026-ai-revenue/) | Books, in the $23 million project of 2024; articles and books since | $49 million in fiscal 2026, and more than $110 million in all | Terms varied, as [The Bookseller](https://thebookseller.com/news/wiley-cambridge-university-press-and-oxford-university-press-confirm-ai-partnerships) reported |
| [Oxford University Press](https://www.insidehighered.com/news/quick-takes/2024/08/05/oxford-university-press-actively-working-ai-companies) | Not disclosed; it confirmed work with companies that build language models | Not disclosed | Not disclosed |
| [Cambridge University Press](https://www.thebookseller.com/news/cambridge-university-press--assessment-writes-to-20k-authors-for-ai-licensing-opt-in) | Nothing announced when it wrote to authors | None | About 20,000 authors were asked for permission first |

**How much of this was journals is not fully known.** No publisher has listed every title. The [Ithaka S+R tracker of these deals](https://sr.ithaka.org/our-work/generative-ai-licensing-agreement-tracker/), last updated on 7 August 2026, reads the Taylor & Francis content as books and not journals, which differs from the Inside Higher Ed report. Several newer journal deals let an AI tool search and quote articles, which is not the same as training on them.

The research these deals draw on is concentrated. Five publishers, among them Elsevier, Wiley, Springer and Taylor & Francis, published [more than half of all papers in 2013](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0127502), and 70% in the social sciences.

This matters for detectors in two ways. First, formal academic prose is part of what the models learned to write, so a careful scholar's own style can look like the machine's. That is what happened in the thesis case, where a supervisor's published paper scored higher on Pangram than the student's chapter. Second, many of the authors were never asked. Their writing helped train the models, and writing like theirs is now what gets flagged.

### Where the two meet

A detector is trained to tell the two sides apart. If its "human" side is mostly American web writing, and its "AI" side is a register shaped by formal English from Africa and Asia, then the line it draws runs between American writers and everyone else. The tests agree. Stanford researchers found that seven detectors called 61% of essays by second language writers AI, while judging essays by American eighth graders [almost perfectly](https://arxiv.org/abs/2304.02819). They traced the error to word choice: less varied vocabulary reads as "predictable", and predictable reads as machine. Black teenagers in the United States were also nearly three times as likely as white teenagers to report being wrongly flagged, according to the Common Sense Media survey in the timeline above.

| Stage | Whose writing shaped it | Evidence |
| --- | --- | --- |
| Web text the model reads | Mostly hosted in the United States, nine tenths English | Dodge et al. 2021; GPT-3; Llama 2 |
| Cleaning that text | Removes minority dialects at higher rates | Dodge et al. 2021 |
| Academic text licensed to AI firms | Books and research from large, mostly English language publishers; many authors not asked | Informa 2024; The Baltimore Banner 2025; Wiley 2024 and 2026 |
| Teaching it to answer politely | Outsourced, in part, to workers in Kenya and elsewhere in Africa | TIME 2023; BBC 2023 and 2026; The Guardian 2024 |
| What a detector learns as "human" | The same web text | How detectors are built |
| Who gets flagged | Second language writers, writers of other Englishes, and formal academic prose | Liang et al. 2023; Common Sense Media 2024 |

This is the strongest argument against using detectors as evidence. The error is not random noise that falls on everyone equally. It falls on the writers whose English the training data left out, and whose register the chatbots borrowed.

## Detectors and humanizers: one market, two sides

A second industry sells "humanizers": tools that rewrite AI text so detectors read it as human. Some companies sell both the detector and the way around it.

{{nodata}}
| Company | Sells a detector | Sells a humanizer | What the humanizer promises |
| --- | --- | --- | --- |
| [ZeroGPT](https://www.zerogpt.com/ai-humanizer) | Yes | Yes, "Powered by" Undetectable AI | Text that will "score as human across advanced AI detection tools" |
| [Undetectable AI](https://undetectable.ai/ai-humanizer) | Yes | Yes | Text that "scores as human across all major detectors" |
| [Grammarly](https://www.grammarly.com/ai-humanizer) | Yes | Yes | Says it is "not intended to bypass AI detectors" |
| [Pangram](https://www.pangram.com/), [GPTZero](https://gptzero.me/) | Yes | No | Both advertise that they catch humanized text |

Checked on 23 December 2026 on each company's own pages.

Each side sells the other's product. Detectors create the fear of being flagged, and humanizers sell relief from it. Humanizers then become the reason to buy the next detector, sold as one that catches humanized text. Where one company sells both, it is paid when you are flagged and again when you pay to stop being flagged. No independent test has shown that any detector inflates its scores to sell a humanizer. The incentive is still there, and nothing in a score lets a writer check it.

The honest writer pays either way. A person who wrote their own text can be flagged by the detector. To avoid that, they can pay a humanizer to rewrite their own words into something less clear. Neither step makes the writing better, and the humanizer helps the cheat far more than it helps the honest writer.

## What Chisel does differently

[Chisel](https://chisel.extrafemi.com) asks a different question. It does not ask who wrote a text. It asks which parts of the text read like a chatbot, and shows them. It is a linter, like a spell checker: it marks words and patterns, gives the reason for each, and leaves the judgment to a person. Its rules come from public field guides, including Wikipedia's [Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing), and each rule is dated.

{{nodata}}
| Problem | What a detector does | What Chisel does |
| --- | --- | --- |
| No reason given | Returns a score or a label | Returns findings. Each quotes the words, names the rule and says why the rule exists. It gives no score. |
| Small rates become many people | Publishes one overall false alarm rate | Holds every rule to a limit of 2% of human passages, for each kind of English separately. A rule over the limit in any group is weakened or removed. |
| Errors fall on some writers more | Uses one model of "human writing" for everyone | Lets the writer say which kind of English they write. Words measured as ordinary there stop counting, and each carries its evidence. |
| Habits borrowed from the accused | Learns them as signs of AI | Measures each word in human news from before 2022, by kind of English, before it can count against anyone. |
| Evasion is cheap | Claims to catch hidden AI writing | Does not claim to. A writer who removes the signs leaves nothing to quote, and Chisel says so. |
| The judge changes without notice | Updates its model in private | Publishes its rule pack with a version, a date and a hash. The same pack gives the same answer on the same text, every time. |
| Makers limit testing | Restricts benchmarks and publishes its own rates | Is open source. The benchmark, the word measurements and the false alarm test are scripts anyone can rerun. |

Two more differences matter to writers. Chisel runs on the writer's own machine or in their browser; it needs no account or key and sends the text nowhere. And a finding can be argued with: when Chisel marks "underscore" in a sentence, the writer can read the reason and decide it is their own word. The only changes Chisel offers are mechanical ones, such as a showy verb or a tracking tag left in a link; everything else stays the writer's to rewrite.

![Chisel's checker on a sample draft. Each mark is coloured by how sure the rule is, and the counts say how many of each](/insights/checker-marks.jpg)

![The same draft further down the page. Every mark has a card that quotes the words and says why they were marked](/insights/checker-reasons.jpg)

## What Chisel measured

Chisel was run over writing by people from before ChatGPT, so none of it can be AI writing: 224 Wikipedia passages and 361 news articles from Nigerian, Ghanaian, Kenyan, Indian, British and American papers published between 2018 and 2021.

```chart
title: Chisel raised a strong finding on 5 of 585 human passages
subtitle: Share of passages written before 2022 with any strong or unambiguous finding, by kind of English. Rule pack 2026.12.21.2.
unit: % of passages
decimals: 1
source: Chisel, docs/varieties.md (21 December 2026) | https://github.com/obasaolorunfemi-ai/chisel/blob/main/docs/varieties.md
note: Samples are small. The American figure is one article of 20 that set off three rules at once. A rate of 0 means probably under 5%, not never.
data:
Wikipedia, 224 passages | 0
American news, 20 articles | 5
British news, 49 articles | 0
Ghanaian news, 73 articles | 0
Indian news, 62 articles | 1.6
Kenyan news, 65 articles | 0
Nigerian news, 92 articles | 3.3
```

On the shorter passages of about 350 words used in the benchmark, Chisel flagged 3 of 426 human passages (1%).

The other side of the trade is what Chisel misses. Chisel was given 69 answers from four AI models to 18 fixed prompts: a news report, an opinion piece and a letter in each of six kinds of English. It flagged 41 of them as written (59%). Forty of those 41 were caught only for Markdown left in plain text, such as a headline wrapped in asterisks. After a light edit that removed the Markdown and swapped about fifteen listed words for plain ones, Chisel flagged 1 of 69.

```chart
title: Once Markdown is removed, Chisel catches almost no AI writing
subtitle: Share of AI answers with a strong finding, as the model wrote them and after a light edit, by the kind of English the prompt asked for. 69 answers from four models.
unit: % of AI answers flagged
decimals: 0
series: As written | Lightly edited
source: Chisel benchmark, scripts/benchmark.mjs (23 December 2026) | https://github.com/obasaolorunfemi-ai/chisel/blob/main/docs/benchmark.md
note: The light edit removes Markdown, straightens quotes, turns long dashes into commas and swaps about fifteen listed words. It does not rewrite sentences.
data:
Nigerian | 58 | 0
Ghanaian | 67 | 0
Kenyan | 64 | 0
Indian | 64 | 0
British | 58 | 8
American | 45 | 0
```

```chart
title: How much raw AI writing Chisel flags depends almost entirely on the model
subtitle: Share of each model's answers with a strong finding, as written. Almost every catch is Markdown left in plain text.
unit: % of answers flagged
decimals: 0
source: Chisel benchmark, scripts/benchmark.mjs (23 December 2026) | https://github.com/obasaolorunfemi-ai/chisel/blob/main/docs/benchmark.md
note: The Claude Opus 5.5 answers were written in the session that built the benchmark, so they are not independent.
data:
Claude Opus 5.5, 18 answers | 0
GLM 5.3, 18 answers | 78
Nemotron 3 Ultra, 16 answers | 75
*Intellect 4, 17 answers | 88
```

This is the honest result. Current models writing news, opinion and letters show few of the habits Chisel looks for once their formatting is gone. If a detector catches most of these answers, Chisel loses on catch rate by a wide margin. That has not been measured, because no detector was run.

## What Chisel does not solve

Chisel is not a better detector. It trades catch rate for findings a writer can check, and that trade has costs.

- **It misses most cleaned up AI writing.** A model writing plain prose, or a person who removes the signs, leaves nothing to quote. Chisel cannot tell a teacher whether an essay was written by AI, and it should not be used to.
- **The samples are small.** 20 American articles, and 49 to 92 for each other kind of English. A rate of 0 out of 65 is consistent with a true rate of up to about 5%.
- **Only news and encyclopedia prose are measured.** Business email, formal letters and student essays are where words such as "kindly" and "delve" are most common in Nigerian and other kinds of English. Those are not measured yet, so false alarms there may be undercounted.
- **Only six kinds of English are measured.** Ghanaian and Indian English have word lists. Nigerian and Kenyan English were measured and no listed word was common enough to need one. Most of the world's English, from South Africa to the Philippines, is not measured yet.
- **The detectors were not run.** Chisel's benchmark is written to call GPTZero, Pangram and ZeroGPT on the same texts, but no keys were used. This essay makes no claim that Chisel beats any detector on catch rate or false alarms.

## What a fair process looks like

The Authors Guild asks anyone using these tools to disclose their method, never to rely on a score alone, and to give the writer a full chance to answer. That last step only works if the writer has something to answer. A quoted finding with a stated reason is something to answer. A percentage is not.

For anyone who has to judge writing, that suggests four rules.

1. **Never act on a score alone.** Treat it as a reason to read again, not a finding.
2. **Ask for the evidence in the text.** If no one can point to the words, there is no case.
3. **Know whose English the tool was built on.** A word that is unusual in American news may be ordinary in Accra, Lagos or Chennai.
4. **Prefer tools that can be checked.** A tool whose rules, data and errors are public can be corrected. A tool that keeps them private can only be trusted.

## Method and sources

**Chisel's numbers** come from its open source repository. The false alarm figures were measured on 21 December 2026 with rule pack 2026.12.21.2; the benchmark was rerun on 23 December 2026 with the same pack. Human writing: Wikipedia featured articles at revisions from before 2022, and news pages captured by the Internet Archive between 2018 and 2021, from two to four papers for each kind of English. Only the addresses are published; the text belongs to its publishers. A passage counts as flagged when it has any strong or unambiguous finding. AI writing: 69 answers to 18 fixed prompts from Claude Opus 5.5, GLM 5.3, Nemotron 3 Ultra and Intellect 4. The full tables are in [docs/varieties.md](https://github.com/obasaolorunfemi-ai/chisel/blob/main/docs/varieties.md) and [docs/benchmark.md](https://github.com/obasaolorunfemi-ai/chisel/blob/main/docs/benchmark.md).

**Claims about detectors** come from the pages linked in the text, opened between 19 and 25 December 2026. The XDA figures are the author's own scans and have not been repeated by anyone else. Two figures were read from secondary pages and not from the original: the Jabarian and Imas result, as summarised on Wikipedia, and Max Spero's acknowledgement of a false flag, reported by The Atlantic and cited on Wikipedia.

**Further reading**

- [GPT detectors are biased against non-native English writers](https://arxiv.org/abs/2304.02819), Liang, Yuksekgonul, Mao, Wu and Zou, Patterns, 2023
- [Why does ChatGPT "delve" so much?](https://arxiv.org/abs/2412.11385), COLING 2025
- [AI systems and the reproduction of (standard) language ideologies in World Englishes](https://arxiv.org/abs/2607.28528), Kingsley Ugwuanyi, 2026
- [Artificial writing and automated detection](https://www.nber.org/papers/w34223), Brian Jabarian and Alex Imas, NBER working paper 34223, 2025
- [Can AI detectors be trusted?](https://authorsguild.org/news/can-ai-detectors-be-trusted/), The Authors Guild, May 2026
- [Chisel: Finding the signs of machine written prose in the open, without a score](https://research.extrafemi.com/read/chisel), Extrafemi Research technical report 26-012
