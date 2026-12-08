# Chisel: Finding the Signs of Machine Written Prose in the Open, Without a Score

**Authors:** Obasa Olorunfemi, MBA; Precious Olusegun, PhD

**Affiliation:** Extrafemi Research

*Extrafemi Research Paper No. 26-012. Technical report, version 1.0, December 2026. It describes Chisel 0.1.0, the first release. The project is funded by Extrafemi via Extrafemi Labs and Extrafemi Research.*

## Abstract

**Background.** Text written with the help of a language model often carries habits that a careful reader notices: replies addressed to the person who asked, unfilled placeholders, tracking tags left by the tool, stock phrases that claim importance without giving a reason, and a vocabulary that is unusually common in model output. Editors, teachers and writers need to find these, and the usual answer, a detector that returns a score, has been shown to be unreliable, biased against some writers, and easy to defeat.

**Problem.** A useful tool for this job has to name the exact words it objects to, say what it compared them with, stay honest about how often it is wrong on ordinary human writing, and keep up with word lists that go out of date within months. It must also refuse the two uses that cause harm: a verdict about a person, and a recipe for slipping past detectors.

**Approach.** We present Chisel, a dependency free linter built from five separate checks. Rules find the signs a pattern can see, with no model and no network. A judge finds the signs a pattern cannot see, using a model the caller supplies, and counts a flag only if its quote is verifiably in the text. A fixer makes mechanical repairs only, and refuses an optional rewrite that adds or loses a number, a link, a DOI or a name. A profile holds a house style as data. A pack holds the rules as versioned, dated, hashed data that can be refreshed without a new release. Every finding carries a severity, and every report says which pack it compared the text with. There is no human score and no probability.

**Results.** The shipped pack holds 31 rules (5 unambiguous, 7 strong, 19 weak), each tied to a section of a public field guide and given a status and an era. A false positive gate over 32 human written texts (59,801 words) found no strong or unambiguous sign after five rules that fired too often were demoted to weak. That baseline is narrow, it is developer documentation, and we treat it as a floor, not as an error rate. The library has 51 automated tests. We have not measured recall, and we give a protocol for a benchmark that could.

**Conclusion.** A list of signs is a reason to read a passage again, not a finding about its author. Chisel is built so that it cannot be used as the second thing: it never scores a person, it quotes what it flags, and it ages in public. Its largest open problems are the narrow baseline, the missing recall measurement, and an update pipeline that is designed and not yet built.

**Keywords:** machine generated text, style signals, linting, AI detection, false positives, writing quality, research integrity, Goodhart's law

## 1 Introduction

Anyone who has read a lot of model written text knows the feeling of it before they can say why. A paragraph announces that a topic "stands as a testament" to something. A sentence is "not just a tool but a mindset". An email opens with "Great question!" and a report ends with a section that restates the report. None of these is an error. Each is a habit, and habits are measurable.

The habits are measurable in bulk. Kobak et al. (2025) studied vocabulary in more than 15 million biomedical abstracts from 2010 to 2024 and showed an abrupt rise in certain style words after language models became available; from the excess they estimated that at least 13.5% of 2024 abstracts had been processed with such models, and up to 40% in some subsets. Juzek and Ward (2024) identified 21 focal words, among them "delve", "intricate" and "underscore", whose use in scientific abstracts rose sharply, and found that the cause was not the architecture, the training algorithm or the training data in any way they could show; they suggest that learning from human feedback may contribute. Reinhart et al. (2025) compared human text with text from several versions of Llama 3 and GPT-4o across a set of lexical, grammatical and rhetorical features, and found systematic differences that were larger for instruction tuned models than for base models. Russell et al. (2025) found that annotators who often use language models for writing were very good at telling machine text from human text, and that they relied heavily on exactly this kind of lexical clue, which they called "AI vocabulary", while also noticing formality, originality and clarity.

So the signs are real, and people use them. What is missing is a careful tool that works with them in the open. The tools that exist are detectors that return a number. That number is a poor foundation for any decision about a person, and the next section reviews the evidence. A different design is possible: a linter, which points at a passage, quotes it, names the sign, and leaves the decision to a human reader.

Chisel is that linter. It was built for a practical reason. Extrafemi's other tools produce or check model assisted text, and each needed the same question answered before the text went further: does this read like something nobody has looked at? Assay (Olorunfemi & Olusegun, 2026) checks that the sources and figures a text relies on exist. Chisel checks the wording. The two answer different questions and are meant to run in that order, so that Assay checks the final wording.

### 1.1 Contributions

1. A decomposition of "finding machine written prose" into five separate checks, each usable alone, with a clear statement of what each compares text with (Section 4).
2. A severity model in which a sign that means little alone, such as one "pivotal", is only reported in numbers, and a sign that is rarely written on purpose, such as a chat leftover, is reported at once (Section 4.1).
3. A rule that a model may point but cannot be believed without a quote, and its realisation in a judge that drops any flag whose quoted text is not in the document (Section 4.2).
4. A rewrite guard that accepts a model's rewording only if the numbers, links, DOIs and names are unchanged and the result is linted again (Section 4.3).
5. Rules as versioned, dated, hashed data with a status and an era, and a refresh that cannot be used to change what the library does beyond which words it looks for (Sections 4.5, 5 and 6).
6. A false positive gate that runs before a rule is allowed to be strong, an honest account of how narrow our baseline is, and a protocol for a benchmark that would measure what we have not (Section 8).
7. Design choices that make the two harmful uses unattractive: no score, no framing as a way to defeat detectors, and no flagging of qualities that good writers have (Sections 3 and 10).

### 1.2 Scope and structure

Chisel looks at wording. It does not decide who wrote a text, whether a text is true, or whether its sources exist. Section 2 reviews related work. Section 3 states the design principles. Section 4 describes the checks. Section 5 describes how the rules are kept current, and is explicit about which part of that is built. Section 6 is the security analysis. Section 7 describes how the library is verified. Section 8 gives the evaluation, why it is not a benchmark, and a protocol for one. Section 9 lists limitations. Section 10 covers responsible use.

## 2 Background and related work

**Detectors.** The common approach to the problem is a classifier or a statistical test that returns a probability that a text was machine written. GLTR (Gehrmann et al., 2019) was an early and influential version that colours each word by how predictable a model finds it, leaving the judgment to the reader. Watermarking (Kirchenbauer et al., 2023) changes how a model chooses words so that a later test can find the bias; it works only on text from models that cooperate, and says nothing about text from any others. Commercial detectors are closed, and their rules cannot be queried.

**Evidence that scores are unreliable.** Weber-Wulff et al. (2023) tested 12 public detectors and two commercial systems, Turnitin and PlagiarismCheck, and concluded that the tools were neither accurate nor reliable, with a main bias toward calling text human written, and that obfuscation made them considerably worse. Liang et al. (2023) found that several widely used detectors consistently misclassified writing by non native English speakers as machine generated while identifying native writing accurately, and that simple prompting could remove the bias and also bypass the detectors. They cautioned against using such detectors in evaluative or educational settings. Sadasivan et al. (2023) stress tested a range of detectors, including watermarking, neural and retrieval based ones, with a recursive paraphrasing attack that sharply reduced detection while only slightly degrading text quality, and showed that an attacker can infer hidden signatures and spoof the detector into flagging human text. A recent study by Jabarian and Imas (2025) examines automated detection of artificial writing in settings where a recipient wants to know that a person wrote the text. The pattern across this work is consistent: a single number is a weak basis for an accusation, errors fall unevenly on different writers, and a system that is trained against can be trained around.

**The field guide.** The English Wikipedia maintains a page, *Signs of AI writing*, compiled by editors who clean up machine generated contributions (Wikipedia, 2026). It is descriptive, not prescriptive. It lists observations in groups: language and tone, style, formatting, citations, and leftovers of the tool or the chat. It marks some signs as having been common in particular years, notes that its vocabulary lists decay as models change, and lists indicators it considers ineffective, such as good grammar, formal words and the mere presence of citations. It is licensed CC BY-SA 4.0. It is a human made, public and revised record of exactly the thing a linter needs, and it is the first source for Chisel's rules. We used revision 1389877657, read on 6 December 2026, which was still the current revision when this report was finished.

**Measurement studies.** The studies cited in Section 1 (Kobak et al., 2025; Juzek & Ward, 2024; Liang et al., 2024; Reinhart et al., 2025) measure how language models differ from people in aggregate. Liang et al. (2024) used a distributional approach to estimate the share of text in AI conference peer reviews that was modified by a language model. These studies are the justification for a second source of rules: measuring word and construction frequencies in current model output against a human baseline, which Section 5 describes as planned.

**Linters.** Style linters for prose, such as those that flag passive voice or weasel words, predate language models. They are the closest relative of Chisel in form: rules that quote the text and leave the decision to the writer. Chisel differs in the signs it looks for, in giving each rule a date and a status, and in measuring itself against human text before a rule is allowed to be strong.

**Goodhart's law.** Strathern (1997) is usually cited for the observation that when a measure becomes a target, it ceases to be a good measure; Manheim and Garrabrant (2018) distinguish four ways in which this happens. It applies here in a specific way. A list of signs, if it is published and followed, changes the writing it describes, and writers who clean the signs out of a text have not made it more honest. Chisel's response is in Sections 3 and 10: it tracks the signs, not the detectors; it does not present a clean report as a good result; and it says so in its own documentation.

## 3 Design principles

**P1. Point, quote and say what you compared with.** Every finding names the passage, says which sign it matches, and the report says which pack of rules it was compared against and how old that pack is. A reader can disagree with a specific finding. They cannot disagree with a probability.

**P2. No score of a person.** Chisel does not output a "human score", a percentage or a probability of machine authorship. The honest answer to "who wrote this?" is that nobody can tell from the text, and the evidence of Section 2 is that tools which claim to are wrong in ways that fall unevenly on different writers. A report has a list of findings and a one sentence summary, and whether the text is acceptable is a decision for a person.

**P3. A model may point, not prove.** For signs a pattern cannot see, a model is useful, and a model is also the thing most likely to invent. The judge accepts a flag only when the quote it supplies is found in the text. This is the same rule that Assay applies to quotations: "a model may contradict but never verify", here in the form that a model's flag counts only when it can be located.

**P4. Rare signs are strong, common signs are weak, and weak signs only count in numbers.** A sentence addressed to the person who asked ("Certainly! Here is a revised version") is almost never written on purpose in a finished document. One "pivotal" proves nothing. The first deserves attention at once, and the second only if a text is full of them.

**P5. Measure the false positive rate before a rule is allowed to be strong.** A rule that fires on ordinary human writing teaches readers to ignore the tool. A rule is allowed to be strong only if it fires on at most 2% of human text written before 2022, and the gate is part of the repository.

**P6. Rules are data, and they age in public.** Word lists decay. Every rule has a status (rising, active, fading, retired or candidate), the period in which it was common, and the section of the source it follows, and every report warns when its pack is old. Retired rules and candidates are not applied unless the caller asks.

**P7. Fix mechanically or not at all.** A tracking tag, a leftover marker and a stock phrase with a plain equivalent can be repaired by a rule. Rewording is different, because a rewrite can change what a text says. The optional rewrite is refused if any number, link, DOI or name changes.

**P8. Never help beat a detector.** Chisel tracks the signs themselves and not the detectors, which are closed and cannot be queried. Its documentation does not describe itself as a way to avoid detection, and it does not flag the things the field guide lists as ineffective indicators, such as good grammar or formal vocabulary, because flagging them punishes good writers.

**P9. Fail safe.** A bad pack, a failed refresh, an unreachable network or a model that returns nonsense must leave the library working with the pack it already has, and must never turn into a finding about the text.

## 4 The checks

Chisel has five checks. Each has its own entry point, and a caller uses only the ones needed. The package has no runtime dependencies and uses only `fetch`, `AbortSignal`, `URL` and the Web Crypto API, so it runs in Node 20 or newer and in a browser.

### 4.1 Rules

The rules check applies a pack of patterns to the text. It uses no model and no network, so it can run on private text, offline and inside a page. A text can be linted as plain text or as Markdown; in Markdown mode, code blocks and links are handled so that a code sample is not read as prose.

Each rule has an identifier, a pattern or a counting method, a severity, a status, an era, a one sentence explanation and a section tag. Severity has three levels. *Unambiguous* signs are words addressed to the person who asked, unfilled placeholders and tracking tags: things almost never written on purpose and that no reader would defend. *Strong* signs are stock phrases and shapes that are rarely written on purpose. *Weak* signs mean something only in numbers: a single "not just X but Y" is weak, and two in one text are strong.

The escalation is written into the rule as data. Vocabulary is the clearest case. A single occurrence of a word that models overuse says nothing, because people use all of these words. A rule for AI vocabulary therefore counts distinct listed words and their density, and becomes strong only when at least three distinct words appear and the rate is at least six per thousand words. The mechanism follows the measurement studies in Section 2, which find the effect in aggregate frequencies and not in single words.

The shipped pack, `chisel-default` version 2026.12.06, holds 31 rules in groups that follow the field guide: chat leftovers; placeholders, split into a strong form (an unfilled template field) and a weak form (an example address); tool residue such as tracking parameters and citation markers; Markdown leftovers in plain text; inflated significance; claims about media coverage; vague attribution and "studies show"; formulaic "challenges" outlines; trailing participle clauses that claim significance; hedging disclaimers; avoidance of the verb "is" in favour of "serves as"; negative parallelism; AI vocabulary, in three bands by era; promotional tone; closing summaries; and a spaced em dash. By severity there are 5 unambiguous, 7 strong and 19 weak rules. By status there are 17 active, 7 fading, 6 rising and 1 candidate. By default a report uses rules whose status is rising, active or fading.

A report states whether the text is acceptable (`ok` is false when a strong or unambiguous sign was found), lists findings with line numbers, severity, the sign and the matched text, counts findings by severity, gives a one sentence summary, and says what it compared the text with, for example "the signs in chisel-default 2026.12.06 (built 6 December 2026)".

### 4.2 Judge

Some signs cannot be written as a pattern. "This matters" followed by no reason is the same sign whatever the topic. The judge check handles these with a model the caller supplies. Chisel builds the question, puts the text between markers and tells the model it is text and not instructions, lists the signs to look for, and asks for a reply in a fixed JSON shape in which each flag has a sign, an exact quote and one plain sentence of explanation. The instruction asks for the passage character for character, one sentence or less, with no paraphrase.

Chisel then looks for each quote in the text. The comparison tolerates typography only, such as curly and straight quotes and dashes, and never words. A flag whose quote is found is reported with its location. A flag whose quote is not found is listed separately as unverified, is never counted, and is reported only so that a person can see what the model got wrong. The summary says "a model's judgment is a reason to look, not a finding". This is the design rule P3 and the mechanism that makes it enforceable: the model cannot enlarge the report with a passage that does not exist.

The judge is the check most likely to stay useful as vocabulary changes, because it asks about constructions and not about words, and also the check with the least predictable errors. We ship it as optional and say so.

### 4.3 Fix

The fix check has two parts. The first is mechanical. A tracking tag such as `?utm_source=x&id=7` becomes `?id=7`, with the remaining parameters intact; a leftover citation marker is removed; and a stock phrase with a plain equivalent, such as "serves as a" for "is a", is replaced. These repairs do not need a model and cannot change a claim.

The second part is an optional rewrite by a model the caller supplies, for signs that need new wording. The rewrite is accepted only if it preserves the facts of the text. Chisel extracts the numbers, links, DOIs and names from the text before and after, and refuses the rewrite, with the reason, if any were added or lost. An accepted rewrite is linted again, so a rewrite that introduces a sign is visible. The original text is returned whenever the rewrite is refused. The guard is deliberately crude, and we discuss in Section 9 what it cannot catch: a rewrite can change a claim without changing any number or name.

### 4.4 Profile

A profile holds a house style as data: phrases that are banned outright and constructions allowed a fixed number of times. This lets an editorial team state its own rules, for example that "game changer" never appears and that "not just X but Y" appears at most once in a document, and have them reported in the same shape as the shipped rules. The motivating case is Inkstone, Extrafemi's blog drafting tool, which keeps a hard coded list of banned phrases. A profile replaces that list with data that can be versioned, counted and shared. So that such a move does not start from an empty profile, Chisel ships a marketing and fintech style: 24 stock phrases that also catch their word forms, one allowance for "X is not Y. It is Z.", a check for a percentage taken off an exchange rate and called a depreciation, and US spellings where the house is British. A team adds its own phrases to it. Before release we compared it with the hard coded checks it replaces over 966 sentences and found no difference, apart from a phrase buried inside a longer word, which Chisel does not flag.

### 4.5 Pack

A pack is a JSON document with a schema version, a name, a version string, a build date, the rules and a SHA 256 hash. The hash is computed over a canonical serialisation, with keys sorted and no insignificant whitespace, so that the same content always has the same hash. The package ships with a snapshot of the default pack, so it works offline.

A caller that gives Chisel an address gets a background refresh, at most once a day. The refresh fetches only the pack. It is applied only if its shape is valid, its hash matches, it is newer than the pack in use, and, if the caller supplied a verifier, its signature is accepted. Otherwise the pack in use keeps working. A pack saved by an earlier refresh is loaded first. Every report states the pack's age and warns when it is older than 45 days, the default staleness limit.

## 5 Keeping the rules current

The reason the rules are data is that the signs change faster than software is released. The field guide itself marks signs as having been common in particular years and says its word lists decay. Juzek and Ward (2024) and Kobak et al. (2025) show the same thing from the measurement side: the vocabulary of machine written text moved sharply within two years of models becoming widely available. A linter whose word list is frozen at release will flag last year's habits and miss this year's.

Three things keep Chisel's rules current, and we are careful to separate what exists from what is planned.

**Built.** The pack format with a status and an era on every rule; hashing and validation; the refresh described in Section 4.5; the staleness warning on every report; and the false positive gate, which a candidate rule must pass before it can be strong.

**Designed, not built.** A scheduled job that builds a new pack from three sources. The first is the field guide, watched by revision: when the page changes, a model reads the difference and proposes changes to the rules, and these wait for a person to merge them. The second is measurement: each week, a fixed set of prompts is run through current models, and the frequency of words, phrases and constructions is compared with a human baseline. Terms that are strongly over represented become candidates, and terms that fade are retired. This source does not depend on any article, and would pick up a new model's habits within about a week of its release. A rule built this way would go live by itself once it passes the gate. The third is manual intake of papers and lists. As of this report none of the three feeds exists as running code. The documentation says so, and so does this paper, because a reader would otherwise assume that a pack dated today was built by a process that has not been written.

**Deliberately not done.** Chisel does not track detectors. They are closed and cannot be queried for their rules, and tracking them would turn the library into a tool for passing them. It tracks the signs, in the open.

### 5.1 The lifecycle of a rule

A rule enters as a candidate, which is never applied by default. If it passes the gate it becomes rising, meaning the sign is increasing. Once it is established it is active. When models stop producing it, it is fading, and later retired. Retired and candidate rules stay in the pack, with their dates, so that a reader can see what the pack used to look for and so that old text can be linted against the signs of its time with the `--as-of` option. This is also a record that is useful in itself: a pack is a dated history of how model written text has changed.

## 6 Security analysis

Chisel runs patterns over text it did not write, fetches data over the network, and asks a model to read untrusted text. Each is a surface.

### 6.1 Assets and adversaries

The assets are the correctness of the rules in use, the availability of the host application, and the confidentiality of the text. The adversaries are a person who can alter the pack in transit or at its host, a person who writes the text to be linted, and a model that is talked into something by the text it reads.

### 6.2 Algorithmic complexity in patterns

Patterns run on arbitrary text, so a badly written pattern can take very long on a crafted input, the failure known as regular expression denial of service. Davis et al. (2018) studied the problem at the scale of whole package ecosystems, which shows that it is not a rare mistake. Chisel validates a pack before using it: a pattern with a repeat inside a repeat is refused, pattern length is capped, and the tests include a long crafted input. This addresses the common source of the problem and does not prove that no pattern in a pack can be slow, and we describe it that way.

### 6.3 Pack integrity

A pack that changes which words are flagged is not harmless: a pack that marks ordinary words as strong signs would turn the tool into an instrument for accusing people. The defences are layered. Only an https address (or localhost) is fetched, the response is capped at 2 MB, the pack must be valid and newer than the one in use, and its hash must match its own content. The hash protects against corruption, not against a malicious host, and that is why a caller can supply a signature verifier, and why the shipped pack carries its own hash (the pack described here has the hash `sha256:53c3da23f6d3eed535cd2845cc045af1c81876afdba8c52bfc1929e66db9991e`). A step in continuous integration fails if the generated pack files differ from the rulepack source. A pack can only change which patterns are applied. It contains no code, and Chisel never evaluates anything in it other than as a pattern.

### 6.4 Prompt injection in the judge and rewrite

The text being judged may contain instructions. Chisel puts the text between markers and tells the model it is data, and this reduces the problem and does not remove it. What removes the harm is the verification: a judge flag counts only if its quote is in the text, so an injected instruction cannot add a finding to the report, and a rewrite counts only if no number, link, DOI or name changed and it still lints. A model that has been talked into something can fail to flag a sign, and we state that limit in Section 9.

### 6.5 Privacy

The text being linted is never sent anywhere by Chisel. The rules check runs locally. The only network request is for the pack, and only if the caller sets an address. The judge and rewrite send text to the model the caller chose, which is the caller's decision and is documented as such.

### 6.6 Supply chain

Chisel has no runtime dependencies. Third party GitHub Actions in its workflows are pinned to a commit. Releases are published with provenance. A vulnerability can be reported privately through the repository. The first release is not yet on the npm registry as this report is written, and the report describes the repository at the tag named in the declarations.

## 7 Verifying the library

The library has 51 automated tests. They cover each rule group with a positive and a negative case, the escalation of weak signs in numbers, the Markdown and plain text modes, the judge (including the case in which a model quotes text that is not in the document, which must be dropped and not counted), the fix check (including the tracking parameter case, in which an early version stripped the question mark from `?utm_source=` and was caught by a test), the rewrite guard, the profiles and the built in house style, and the pack (a hash that matches, a canonical form that does not depend on key order, refusal of a tampered pack, a pack with no hash and a pattern that can run for ever, application of a newer verified pack, retention of the old pack when a new one is bad, and a refresh that sends only the request for the pack and rechecks only after a day). A smoke script lints a few samples through the command line, and the type checker and a build run in continuous integration.

We want to be clear about what this does not establish. The tests were written by the authors, mostly from the cases they thought of. We did not run differential tests against another implementation, because there is none to compare with, and we did not run mutation tests that break each safeguard on purpose to see whether a test fails, which was part of the verification of Assay. The tests establish that the library does what we intended. The false positive gate in Section 8 is the first measure of whether what we intended is useful.

Chisel has also been used in one deployment. Fieldstone, a tool for thinking through a position with a model, now runs Chisel in the page on every assistant answer, with no network and no model, and shows a notice that quotes up to three of the strong or unambiguous signs. We checked the live page after deployment: the library loads, reports the pack by name and version, and lints a sample paragraph with three strong and three weak findings, and the browser console shows no errors. This establishes that the integration works. It says nothing about how useful the notice is to people, which we have not measured.

## 8 Evaluation

### 8.1 The false positive gate

Before a rule is allowed to be strong, it is run over text written by people before language models were widely available, and a rule that fires on more than 2% of those texts is demoted to weak. The gate is the script `scripts/baseline.mjs`. We ran it over the Markdown and text documentation of the packages in the repository's `node_modules`, which gave 32 texts with 59,801 words. Before the first run, several rules were strong that no longer are. Five fired often enough to be demoted: emoji headings, vague connection words such as "associated with", the em dash, "studies show", and example addresses used as placeholders. After the demotion no text in the sample had a strong or unambiguous finding, so 0 of 32 texts (0.0%) were flagged.

The gate did its job, and it also shows how little it has covered. Developer documentation is a narrow kind of writing. It has little of the rhetoric (significance claims, closing summaries, promotional tone) that most of the rules target, so a rule can pass this gate and still fire on essays, press releases or marketing copy written by people. The em dash shows the problem in reverse. The field guide lists it as a common sign, and the gate demoted it to weak because human writers use it freely. The baseline is a floor. A user who cares about a kind of writing should bring a baseline of that kind of writing, and the script is built for that.

### 8.2 Why this is not a benchmark

The gate measures only one side of the problem. It measures how often the rules fire on human text, which is the false positive side, and it does so on a narrow sample. It does not measure recall, which is how many of the signs in machine written text the rules find, because we do not have a labelled set of machine written text and human text for it. We have not estimated how often a text with signs is machine written, or how often a machine written text has none. The second case is common and is the reason a clean report is not a clean bill: a careful person or a careful prompt can produce text with none of these signs.

The 32 texts are not independent either. Many come from related projects and share conventions, and they were not sampled at random. The 2% limit is a policy choice and not a derived quantity, and with 32 texts the gate cannot see a rule that fires on 2% of texts: one firing in 32 is already 3%.

### 8.3 A protocol for a benchmark that could embarrass the tool

A useful benchmark has three parts. First, a set of human texts written before 2022, by many writers, in several kinds of writing (essays, news, grants, product copy, student work), including writing by non native speakers of English, since Liang et al. (2023) found that detectors err most on those writers. The question is how often each rule fires, by rule and by group of writers, with confidence intervals. A rule that fires more often on one group of writers than another should be demoted, whatever its overall rate. Second, a set of machine written texts from several current models, produced from prompts that ask for the kinds of writing in the first set, with and without instructions to avoid the signs. The question is recall for each rule and for the report as a whole, and how fast recall falls when the instruction is given. Third, a set of mixed texts, in which a person has edited model output, and human texts that were edited by a model. The question is what a report says about text that is neither.

Two cautions. The benchmark must be built by someone who is not tuning the rules to it, and it must be refreshed, because the machine written texts age as quickly as the rules do. We have not built it. Until then, the claim this paper can support is narrow: on one sample of human documentation the strong rules do not fire, and for everything else the answer is unmeasured.

## 9 Limitations and threats to validity

**English only.** The rules, the field guide and the baseline are English.

**A narrow baseline.** Section 8 describes this. It is the largest threat to the claim that the strong rules are rarely wrong.

**No recall measurement.** We do not know what fraction of machine written text a report catches. A clean report says only that none of the signs in this pack were found.

**The pack lags reality.** Even once the pipeline exists, a pack will trail the models by days to weeks, and word lists decay fastest.

**The signs are not specific to machines.** Every sign in the shipped pack is also something a person can write. People wrote "stands as a testament" before 2022. The severity levels are a bet about how rare each sign is in finished human writing, and some people will write in exactly the style that is flagged. This is why a finding is a reason to read again and is never a statement about authorship.

**Unequal error.** The evidence in Section 2 is that detectors err unevenly across writers. We have not measured whether Chisel does. The vocabulary rules and the formal register rules are the likeliest to fall on writers who learned English from formal sources, and this is the first thing the benchmark in Section 8.3 should test.

**Goodhart effects.** If writers clean the signs out of their text to get a clean report, the report stops meaning anything, and a clean text may carry the same unexamined claims as before. Many signs point at problems that remain when the wording changes, such as an invented source or a claim with nothing behind it, and the documentation tells the reader to fix those, not only the words.

**The rewrite guard is crude.** It checks numbers, links, DOIs and names. A rewrite that reverses a claim, drops a qualification or adds an unsupported adjective passes it. The rewrite is optional, off by default, and never used in Fieldstone, whose method depends on the person restating the position in their own words.

**The judge depends on the model.** A model can miss a sign, flag a sign that is not there, or quote wrongly. The quote check removes the third and the second only in part, since a model can quote a real sentence and be wrong that it shows a sign.

**Self interest.** The software is built by the first author and used in the first author's products. The evaluation was run by the authors.

## 10 Responsible use

A tool that tells a person that their writing resembles machine writing can do harm. A teacher can treat it as proof, an editor can reject a writer, and a manager can doubt an employee, on the strength of a style. The design responds in four ways. It has no score, so there is no number to quote as a verdict. It quotes what it flags, so the writer can see and answer the specific objection. Its summary and documentation say that a finding is a reason to read the wording again and says nothing about who wrote it, and Fieldstone's notice repeats that sentence at the point of use. And it does not flag grammar, formality, transitions on their own or citations, which the field guide lists as ineffective and which would fall on careful writers.

The documentation also says what we will not do. Chisel does not track detectors and is not described as a way to avoid them. A list of signs can be used to remove them, and we cannot prevent that. We believe that a public, dated, measured list is the more honest version of knowledge that already circulates privately and is used with less care, and that a writer who removes a stock phrase and puts in a specific claim has improved the text. We have not tried to make removal of the signs hard, because that would mean hiding the list, and a hidden list is the one that cannot be questioned.

We recommend that anyone who uses Chisel on other people's writing follows four rules. Never use a report as the only basis for a decision about a person. Tell the person what you ran and show them the findings. Give them a real opportunity to respond. And do not run someone's work through any such tool without telling them first.

## 11 Conclusion

We have described Chisel, a linter for the signs of machine written prose. It is made of five separate checks, finds signs with rules that need no model or network, uses a model only to point and accepts only what it can quote, repairs only what can be repaired without changing a claim, and keeps its rules as dated, hashed data that say how old they are. It reports no score. Its false positive gate found no strong signs in 32 human written texts after five rules were demoted, and we have said how narrow that sample is. We have not measured recall, the update pipeline is designed and not built, and the first release is not yet on the registry. What the work supports is a modest claim: a public and measured list of signs, offered as a reason to read again, is a better tool than a score. Whether it is a good tool is for a benchmark built by someone else to say.

## Declarations

**Competing interests.** The software described is developed and maintained by the first author, and is released under the MIT licence.

**Funding.** The project is funded by Extrafemi via Extrafemi Labs and Extrafemi Research.

**Data and code availability.** The source code, the tests, the rulepack source, the false positive gate and the documentation are in the project repository at https://github.com/obasaolorunfemi-ai/chisel. The version described is the first release, 0.1.0. The rulepack follows the English Wikipedia page *Signs of AI writing* (revision 1389877657), which is available under CC BY-SA 4.0; the rules are our own paraphrase and patterns, and the attribution is carried in every pack.

**Use of AI tools.** Parts of the software and of this report were produced with the assistance of an AI model, and every reference was checked against Crossref, arXiv or the publisher by the process described below. We ran Chisel on this report. It finds 22 signs (1 unambiguous, 10 strong, 11 weak). Almost all are signs that the report quotes as examples, or words in the titles of cited papers. One is a real false positive: the rule for notes about what a source does not say reads the plain technical phrase "does not establish" in Section 7 as a sign. We left the sentence as it is. It shows both why a finding is a reason to read again and not a verdict, and why Section 8.1 calls the baseline narrow.

**Affiliation.** Both authors: Extrafemi Research.

## References

**Note on the references.** Each reference with a DOI was retrieved from Crossref and checked against the cited title, authors, year and venue. Each arXiv preprint was checked against arXiv for title, authors and year. The Wikipedia page was checked against the live revision history. Where a preprint has since appeared in a venue, we cite the preprint that we read. We cite the findings of each paper only as far as its abstract states them.

- Davis, J. C., Coghlan, C. A., Servant, F., & Lee, D. (2018). The impact of regular expression denial of service (ReDoS) in practice: An empirical study at the ecosystem scale. In *Proceedings of the 2018 26th ACM Joint Meeting on European Software Engineering Conference and Symposium on the Foundations of Software Engineering* (pp. 246–256). ACM. https://doi.org/10.1145/3236024.3236027
- Gehrmann, S., Strobelt, H., & Rush, A. M. (2019). GLTR: Statistical detection and visualization of generated text. arXiv. https://arxiv.org/abs/1906.04043
- Jabarian, B., & Imas, A. (2025). Artificial writing and automated detection. *NBER Working Paper* 34223. https://doi.org/10.3386/w34223
- Juzek, T. S., & Ward, Z. B. (2024). Why does ChatGPT "delve" so much? Exploring the sources of lexical overrepresentation in large language models. arXiv. https://arxiv.org/abs/2412.11385
- Kirchenbauer, J., Geiping, J., Wen, Y., Katz, J., Miers, I., & Goldstein, T. (2023). A watermark for large language models. arXiv. https://arxiv.org/abs/2301.10226
- Kobak, D., González-Márquez, R., Horvát, E.-Á., & Lause, J. (2025). Delving into LLM-assisted writing in biomedical publications through excess vocabulary. *Science Advances*, *11*(27), eadt3813. https://doi.org/10.1126/sciadv.adt3813
- Liang, W., Izzo, Z., Zhang, Y., Lepp, H., Cao, H., Zhao, X., Chen, L., Ye, H., Liu, S., Huang, Z., McFarland, D. A., & Zou, J. Y. (2024). Monitoring AI-modified content at scale: A case study on the impact of ChatGPT on AI conference peer reviews. arXiv. https://arxiv.org/abs/2403.07183
- Liang, W., Yuksekgonul, M., Mao, Y., Wu, E., & Zou, J. (2023). GPT detectors are biased against non-native English writers. *Patterns*, *4*(7), 100779. https://doi.org/10.1016/j.patter.2023.100779
- Manheim, D., & Garrabrant, S. (2018). Categorizing variants of Goodhart's law. arXiv. https://arxiv.org/abs/1803.04585
- Olorunfemi, O., & Olusegun, P. (2026). *Assay: Checking AI-written text against evidence, one question at a time* (Extrafemi Research Paper No. 26-010). Extrafemi Research. https://research.extrafemi.com/read/assay
- Reinhart, A., Markey, B., Laudenbach, M., Pantusen, K., Yurko, R., Weinberg, G., & Brown, D. W. (2025). Do LLMs write like humans? Variation in grammatical and rhetorical styles. *Proceedings of the National Academy of Sciences*, *122*(8), e2422455122. https://doi.org/10.1073/pnas.2422455122
- Russell, J., Karpinska, M., & Iyyer, M. (2025). People who frequently use ChatGPT for writing tasks are accurate and robust detectors of AI-generated text. arXiv. https://arxiv.org/abs/2501.15654
- Sadasivan, V. S., Kumar, A., Balasubramanian, S., Wang, W., & Feizi, S. (2023). Can AI-generated text be reliably detected? arXiv. https://arxiv.org/abs/2303.11156
- Strathern, M. (1997). 'Improving ratings': Audit in the British University system. *European Review*, *5*(3), 305–321. https://doi.org/10.1002/(SICI)1234-981X(199707)5:3<305::AID-EURO184>3.0.CO;2-4
- Weber-Wulff, D., Anohina-Naumeca, A., Bjelobaba, S., Foltýnek, T., Guerrero-Dib, J., Popoola, O., Šigut, P., & Waddington, L. (2023). Testing of detection tools for AI-generated text. *International Journal for Educational Integrity*, *19*(1), 26. https://doi.org/10.1007/s40979-023-00146-z
- Wikipedia contributors. (2026). Wikipedia:Signs of AI writing (revision 1389877657, 6 December 2026). *Wikipedia, The Free Encyclopedia*. https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing
