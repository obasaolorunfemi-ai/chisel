// The default rulepack, as data. `npm run pack:embed` turns this file into packs/default.json (with its hash) and src/defaultpack.ts.
//
// Where the signs come from. The first and main source is the English Wikipedia field guide "Signs of AI writing" (Wikipedia:Signs of AI writing,
// text available under CC BY-SA 4.0). The rules here are our own paraphrase and our own patterns, each tagged with the section of the guide it
// follows. The guide is descriptive: it lists observations, not rules, and says word lists decay. So every rule carries a status and an era.
//
// status:  rising | active | fading | retired | candidate
//   candidate  seen in one place only, or too common in ordinary writing to flag on its own. Never matched by default.
//   retired    no longer a reliable sign. Kept so old reports still explain themselves. Never matched by default.
// severity: unambiguous (almost never written by a person on purpose) | strong | weak (only means something in numbers)
// A weak sign on its own proves nothing. `escalate` raises a sign to strong when the same text has it enough times.
//
// What is deliberately NOT here: the signs the guide lists as ineffective (perfect grammar, formal words, transitions on their own, bland tone,
// sources being present). Flagging those would punish good writers.

const r = String.raw;
const SRC = (section) => ({ name: 'Wikipedia: Signs of AI writing', section, license: 'CC BY-SA 4.0 (paraphrased)', url: 'https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing' });
const HUM = (section) => ({ name: 'Open humanizer pattern lists', section, license: 'MIT (idea; the expression is Chisel\'s own)', url: 'https://github.com/Aboudjem/humanizer-skill' });

export const pack = {
  schema: 1,
  name: 'chisel-default',
  version: '2026.12.21.2',
  generatedAt: '2026-12-21T22:44:29.000Z',
  sources: [
    { name: 'Wikipedia: Signs of AI writing', revision: 1389877657, retrieved: '2026-12-06' },
    { name: 'brandonwise/humanizer, pattern catalogue (MIT)', retrieved: '2026-12-08' },
    { name: 'Aboudjem/humanizer-skill, pattern catalogue (MIT)', retrieved: '2026-12-08' },
  ],
  models: ['GPT-4', 'GPT-4o', 'GPT-5', 'Gemini', 'Claude', 'Grok'],
  attribution: 'Rules paraphrase the Wikipedia field guide "Signs of AI writing" (CC BY-SA 4.0). Further habits follow ideas in the brandonwise/humanizer and Aboudjem/humanizer-skill pattern lists (MIT). The guide is descriptive and says its word lists decay.',
  rules: [
    // ---------- Things no person writes on purpose ----------
    {
      id: 'chat-leftover', group: 'chat leftovers', sign: 'Words meant for the person asking, left in the text', kind: 'pattern',
      match: [
        r`\bI hope this helps\b`, r`\bhope this helps\b`, r`\byou(?:'|’)re absolutely right\b`, r`\blet me know if (?:you|there)\b`,
        r`\bwould you like me to\b`, r`\bis there anything else\b`, r`\bas an AI(?: language model| assistant)?\b`, r`\bas a large language model\b`,
        r`\bI(?:'|’)m sorry,? but\b`, r`\bI cannot (?:offer|provide|give) (?:medical|legal|financial) advice\b`,
        r`(?:^|\n)\s*(?:Certainly|Of course|Absolutely|Sure thing)[!,.]`, r`\bhere(?:'|’)s a (?:revised|rewritten|polished|shorter|more detailed) (?:version|draft)\b`,
        r`\bhere is (?:a|the) (?:revised|rewritten|polished|more detailed) (?:version|draft|breakdown)\b`,
      ],
      severity: 'unambiguous', status: 'active', era: { from: '2022-11' },
      message: 'This reads as the chatbot talking to its user. It was pasted along with the answer.',
      source: SRC('Communication intended for the user'),
    },
    {
      id: 'knowledge-cutoff', group: 'chat leftovers', sign: 'A statement about the model\'s training date', kind: 'pattern',
      match: [r`\bup to my last (?:training )?(?:update|cutoff)\b`, r`\bas of my (?:last )?knowledge (?:update|cutoff)\b`, r`\bmy knowledge cutoff\b`],
      severity: 'unambiguous', status: 'fading', era: { from: '2022-11', to: '2023-12' },
      message: 'A knowledge cutoff note from an older model.',
      source: SRC('Historical indicators: Statements about knowledge cutoffs'),
    },
    {
      id: 'prompt-refusal', group: 'chat leftovers', sign: 'A refusal or apology from the model', kind: 'pattern',
      match: [r`\bas an? (?:AI|large) language model\b`, r`\bI(?:'|’)m (?:just )?an AI\b`, r`\bI can(?:'|’)?t (?:assist|help) with that\b`],
      severity: 'unambiguous', status: 'fading', era: { from: '2022-11', to: '2024-12' },
      message: 'A refusal note from the model.',
      source: SRC('Historical indicators: Prompt refusal'),
    },
    {
      id: 'placeholder-text', group: 'placeholders', sign: 'Blanks that were never filled in', kind: 'pattern',
      match: [r`\bINSERT_[A-Z0-9_#]+\b`, r`\[(?:insert|add|your)\b[^\]\n]{0,40}\]`, r`\b20\d\d-(?:xx|XX)-(?:xx|XX)\b`],
      severity: 'strong', status: 'active', era: { from: '2022-11' },
      message: 'This looks like a fill in the blank that nobody filled in.',
      source: SRC('Phrasal templates and placeholder text'),
    },
    {
      id: 'placeholder-weak', group: 'placeholders', sign: 'Template style blanks and example links', kind: 'pattern',
      match: [r`\[(?:Name|Date|Company|Title|URL|Link|Source|Your Name)\]`, r`\bhttps?://(?:www\.)?example\.(?:com|org)/[^\s)]+`, r`\{\{\s*[A-Za-z_ ]{3,30}\s*\}\}`],
      severity: 'weak', status: 'active', era: { from: '2022-11' }, escalate: { at: 3, to: 'strong' },
      message: 'A template style blank or an example link. Developer documentation uses these on purpose, so it is weak unless there are several.',
      source: SRC('Phrasal templates and placeholder text'),
    },
    {
      id: 'tracking-param', group: 'tool residue', sign: 'A link carrying the chatbot\'s tracking tag', kind: 'pattern',
      match: [r`[?&]utm_source=(?:openai|chatgpt\.com|copilot\.com)\b`, r`[?&]referrer=grok\.com\b`],
      severity: 'unambiguous', status: 'active', era: { from: '2024-06' },
      message: 'The link carries the tracking tag an AI tool adds when it fetches a page. It shows where the link came from, not that the writing was generated.',
      source: SRC('Citations: utm_source'),
      fix: { kind: 'strip-query-param', params: ['utm_source', 'referrer'] },
    },
    {
      id: 'citation-residue', group: 'tool residue', sign: 'The tool\'s internal citation markers', kind: 'pattern',
      match: [r`contentReference\[oaicite:\d+\]\{[^}]*\}`, r`:contentReference\[oaicite:\d+\]`, r`【\d+:\d+†[^】]*】`, r`\boaicite:\d+`, r`\bciteturn\d{1,4}(?:search|view|news|file)\d{1,4}`, r`\bturn\d+(?:search|view|news|file)\d+\b`, r`\boai_citation\b`, r`\bgrok_card\b`, r`\[\d+\]\(https?://[^)]*utm_source=[^)]*\)`],
      severity: 'unambiguous', status: 'active', era: { from: '2023-06' },
      message: 'An internal citation marker from the AI tool was left in the text.',
      source: SRC('Markup irregularities'),
      fix: { kind: 'strip' },
    },

    // ---------- Formatting left over from a chat window ----------
    {
      id: 'markdown-in-plain', group: 'markdown leftovers', sign: 'Chat formatting where plain text was wanted', kind: 'pattern',
      match: [r`\*\*[^*\n]{1,120}\*\*`, r`(?:^|\n)#{1,6}\s+\S`, r`(?:^|\n)\s*-{3,}\s*(?:\n|$)`, "```"],
      severity: 'strong', status: 'active', era: { from: '2022-11' },
      appliesTo: ['plain'],
      message: 'Markdown marks (asterisks, hash headings, rules, code fences) in text that is not meant to be Markdown.',
      source: SRC('Markup irregularities'),
      fix: { kind: 'strip-markdown' },
    },
    {
      id: 'emoji-heading', group: 'style', sign: 'An emoji at the front of a heading or list entry', kind: 'pattern',
      match: [r`(?:^|\n)[ \t#>*-]*\p{Extended_Pictographic}`],
      severity: 'weak', status: 'active', era: { from: '2023-01' },
      message: 'An emoji opens a heading or list entry. Common in README files written by people too, so it never counts as strong.',
      source: SRC('Style'),
    },

    // ---------- Stock phrases that puff up importance ----------
    {
      id: 'significance-stock', group: 'inflated significance', sign: 'Stock phrases that say a thing matters, without saying why', kind: 'pattern',
      match: [
        r`\b(?:stands|serves) as (?:a|an) (?:testament|reminder|symbol|beacon)\b`, r`\b(?:is|was|are|were) (?:a|an) (?:testament|reminder) (?:to|of)\b`, r`\ba testament to\b`,
        r`\b(?:marking|marks|marked) (?:a|an) (?:pivotal|crucial|significant|key|turning) (?:moment|point|shift)\b`, r`\bkey turning point\b`,
        r`\b(?:an? )?(?:evolving|ever[- ]changing|rapidly changing) (?:landscape|world)\b`, r`\bindelible mark\b`, r`\bdeeply rooted in\b`,
        r`\bsetting the stage for\b`, r`\b(?:represents|marks) a (?:significant |major |broader )?shift\b`, r`\bplays? an? (?:crucial|pivotal|vital|significant|key|important) role\b`,
        r`\b(?:underscores?|highlights?|underscoring|highlighting) (?:its|the|their) (?:importance|significance|role)\b`,
        r`\b(?:symbolizing|reflecting|reflects|reflected) (?:its|the|their) (?:ongoing|enduring|lasting|growing|broader|wider)\b`,
        r`\bfocal point\b`, r`\bforms? part of the wider\b`, r`\bcontribut(?:es|ing) to the (?:broader|wider|rich|growing)\b`,
        r`\b(?:was|is|were|are) part of a (?:broader|wider|larger) (?:movement|trend|effort)\b`,
      ],
      // Weak since pack 2026.12.21.2: as strong it fired on 4.1% of Ghanaian news from before 2022, over the 2% limit (docs/varieties.md).
      severity: 'weak', status: 'active', era: { from: '2023-01' },
      message: 'A stock phrase that claims importance without saying what the importance is. News writers use these too, so it is a weak sign. Replace it with the specific fact.',
      source: SRC('Content: Undue emphasis on significance, legacy, and broader trends'),
    },
    {
      id: 'shaped-discussions', group: 'inflated significance', sign: 'Claims that a topic shaped the debate about other topics', kind: 'pattern',
      match: [r`\b(?:has|have|had) (?:shaped|sparked|generated|prompted|fueled|contributed to) (?:conversations|discussions|debate|debates|reflection|wider discussions)\b`, r`\braising (?:philosophical|important|broader) questions\b`],
      severity: 'weak', status: 'active', era: { from: '2024-06' }, escalate: { at: 2, to: 'strong' },
      message: 'Says the subject influenced a wider debate, without naming the debate.',
      source: SRC('Content: Claims that a topic has influenced discussions about related topics'),
    },
    {
      id: 'notability-attribution', group: 'media coverage claims', sign: 'Proving importance by listing who covered it', kind: 'pattern',
      match: [
        r`\bindependent coverage\b`, r`\b(?:local|regional|national|international|major|prominent|leading) (?:media|news) outlets\b`, r`\b(?:music|business|tech|trade) (?:outlets|publications)\b`,
        r`\b(?:has been|have been|was|were) (?:extensively |widely )?(?:documented|featured|profiled|covered|mentioned) (?:in|across|by)\b`,
      ],
      severity: 'weak', status: 'rising', era: { from: '2025-06' }, escalate: { at: 2, to: 'strong' },
      message: 'Leans on where the subject was covered rather than saying what happened.',
      source: SRC('Content: Undue emphasis on notability, attribution, and media coverage'),
    },
    {
      id: 'identification-by-record', group: 'media coverage claims', sign: 'Stressing that a record or profile lists a fact', kind: 'pattern',
      match: [
        r`\b(?:his|her|their|its) (?:institutional |professional |personal |parliamentary |official )?(?:curriculum vitae|CV|profile|record|biography|website|listing)(?: also)? (?:lists|records|identifies|describes|states|notes)\b`,
        r`\b(?:according to|as per) the (?:curriculum vitae|CV|profile|records?|filings?) (?:submitted|filed)\b`, r`\bis listed in\b`,
      ],
      severity: 'weak', status: 'rising', era: { from: '2026-01' }, escalate: { at: 2, to: 'strong' },
      message: 'Stresses that a record or profile contains the fact, instead of stating the fact.',
      source: SRC('Content: Undue emphasis on identification by primary or tertiary sources'),
    },
    {
      id: 'online-presence', group: 'media coverage claims', sign: 'A line about keeping an active online presence', kind: 'pattern',
      match: [r`\bmaintains? an? (?:active |strong )?(?:digital|social media|online) presence\b`, r`\bstrong (?:digital|online) presence\b`],
      severity: 'strong', status: 'active', era: { from: '2024-01' },
      message: 'Filler about an active social media presence.',
      source: SRC('Content: Undue emphasis on online presence'),
    },
    {
      id: 'vague-connection', group: 'vague wording', sign: 'Vague words for a relationship that could be stated plainly', kind: 'pattern',
      match: [r`\b(?:was|were|is|are) (?:widely |particularly |closely )?(?:associated|connected) (?:with|to)\b`, r`\bin (?:connection|association) with\b`],
      severity: 'weak', status: 'rising', era: { from: '2025-06' },
      message: 'Says two things are "connected" or "associated" where the actual relationship (led, founded, taught at) could be stated.',
      source: SRC('Content: Vague expression of connection or association'),
    },
    {
      id: 'vague-attribution', group: 'vague wording', sign: 'An opinion given to no one in particular', kind: 'pattern',
      match: [r`\b(?:industry reports?|observers have (?:cited|noted|pointed out)|experts (?:argue|say|believe|suggest)|some critics argue|critics (?:argue|say)|several (?:publications|sources have))\b`],
      // Weak since pack 2026.12.21.2: as strong it fired on 4.1% of British and 3.2% of Indian news from before 2022, over the 2% limit (docs/varieties.md).
      severity: 'weak', status: 'active', era: { from: '2023-01' },
      message: 'Gives an opinion or a claim to a vague group. Reporters write this too, so it is a weak sign. Name the source or cut the sentence.',
      source: SRC('Content: Vague attributions and overgeneralization of opinions'),
    },
    {
      id: 'vague-evidence', group: 'vague wording', sign: '"Studies show" with no study named', kind: 'pattern',
      match: [r`\b(?:studies|research|surveys|reports) (?:show|suggest|indicate|have shown) (?:that )?`],
      severity: 'weak', status: 'active', era: { from: '2023-01' }, escalate: { at: 2, to: 'strong' },
      message: 'Points at evidence without naming it. People write this too, so once is weak.',
      source: SRC('Content: Vague attributions and overgeneralization of opinions'),
    },
    {
      id: 'challenges-outline', group: 'formulaic endings', sign: 'The "despite challenges" ending', kind: 'pattern',
      match: [
        r`\bdespite (?:its|these|the|such|several|numerous|those) [^.\n]{0,80}\b(?:challenges?|setbacks|obstacles)\b`, r`\b(?:faces?|face|facing) (?:several|numerous|many|a number of|ongoing) (?:challenges|obstacles)\b`,
        r`(?:^|\n)\s*#{0,6}\s*(?:Challenges and (?:Legacy|Opportunities|Future Prospects)|Future (?:Outlook|Prospects)|Awards and (?:Recognition|Achievements))\s*(?:\n|$)`,
        r`\bthe future (?:looks|remains) (?:bright|promising)\b`,
      ],
      severity: 'strong', status: 'active', era: { from: '2023-06' },
      message: 'The "despite its challenges, it continues to" outline ending.',
      source: SRC('Content: Outline-like conclusions about challenges and future prospects'),
    },
    {
      id: 'superficial-participle', group: 'superficial analysis', sign: 'An "-ing" phrase tacked on to give an opinion', kind: 'pattern',
      match: [r`, (?:highlighting|underscoring|emphasizing|showcasing|reflecting|symbolizing|ensuring|fostering|cultivating|encompassing|enhancing|contributing to|demonstrating|illustrating) (?:the|its|their|a|an|how|that|his|her)\b`, r`\b(?:valuable|rich) insights?\b`, r`\b(?:resonates?|aligns?) with\b`],
      severity: 'weak', status: 'active', era: { from: '2023-01' }, escalate: { at: 3, to: 'strong' },
      message: 'An "-ing" clause that comments on the sentence instead of adding a fact.',
      source: SRC('Content: Superficial analyses'),
    },
    {
      id: 'hedge-source-availability', group: 'hedging disclaimers', sign: 'A note about what the sources do not say', kind: 'pattern',
      match: [
        r`\bwhile specific details (?:are|is|remain) (?:limited|scarce|unavailable)\b`, r`\bnot (?:widely|publicly) (?:available|documented|disclosed)\b`, r`\b(?:in|from) the (?:provided|available|supplied) (?:sources?|materials?|search results|information)\b`,
        r`\bbased on (?:the )?(?:available|provided) (?:information|sources?|materials?)\b`, r`\b(?:maintains?|keeps?) (?:a )?(?:low profile|personal details private|his personal life private|her personal life private)\b`,
        r`\bdoes not (?:by itself |itself )?establish\b`, r`\bshould (?:be )?(?:not be )?confused with\b`,
      ],
      severity: 'strong', status: 'rising', era: { from: '2024-06' },
      message: 'A disclaimer about source availability or how to read a source. It often covers a gap with a guess.',
      source: SRC('Communication intended for the user: Hedging disclaimers about source availability and recommended usage'),
    },
    {
      id: 'corrective-rather-than', group: 'hedging disclaimers', sign: 'Warning that a claim should be read as X rather than Y', kind: 'pattern',
      match: [r`\bshould be (?:treated|presented|read|understood|viewed|regarded) as [^.\n]{1,80}\brather than\b`, r`\bis (?:best |better )?(?:treated|understood|read|viewed) as [^.\n]{1,60}\brather than\b`],
      severity: 'weak', status: 'rising', era: { from: '2026-07' }, escalate: { at: 2, to: 'strong' },
      message: 'A "treat this as X rather than Y" warning about how to use a source or claim.',
      source: SRC('Communication intended for the user: Hedging disclaimers (mid 2026 onward)'),
    },

    // ---------- Sentence shapes ----------
    {
      id: 'copula-avoidance', group: 'avoided plain verbs', sign: '"Serves as" and "boasts" where "is" and "has" would do', kind: 'pattern',
      match: [r`\b(?:serves|stands|functions|operates) as (?:a|an|the)\b`, r`\bboasts (?:a|an|the|over|more)\b`, r`\b(?:features|offers|maintains) (?:a|an) (?:wide|diverse|rich|variety|range|total|number)\b`],
      severity: 'weak', status: 'active', era: { from: '2023-01' }, escalate: { at: 2, to: 'strong' },
      message: 'A showy verb where "is" or "has" would read more plainly.',
      source: SRC('Language and grammar: Avoidance of basic copulatives'),
      fix: { kind: 'replace-map', map: { 'serves as a': 'is a', 'serves as an': 'is an', 'serves as the': 'is the', 'stands as a': 'is a', 'stands as an': 'is an', 'stands as the': 'is the', 'functions as a': 'is a', 'functions as an': 'is an', 'functions as the': 'is the', 'boasts a': 'has a', 'boasts an': 'has an', 'boasts the': 'has the' } },
    },
    {
      id: 'negative-parallelism', group: 'negative parallelism', sign: '"Not just X, but Y" and "It\'s not X, it\'s Y"', kind: 'pattern',
      match: [
        r`\bnot only\b[^.!?\n]{1,140}\bbut (?:also )?`, r`\b(?:it|this|that|he|she|they)(?:'|’)?s? (?:is |are )?not just\b[^.!?\n]{1,120}`, r`\bnot just\b[^.!?\n]{1,100}\b(?:but|it(?:'|’)s|it is)\b`,
        r`\b(?:it|this|that|they)(?:'|’)?s?(?: is| are)? not (?:a |an |the )?[^.!?\n]{1,70}[,;:\u2014\u2013-]\s*(?:it(?:'|’)s|it is|but|rather)\b`, r`\bno [^.,\n]{1,40}, no [^.,\n]{1,40}, (?:just|only)\b`,
        r`\b(?:is|was|are|were) not [^.!?\n]{1,80}, but\b`,
      ],
      severity: 'weak', status: 'active', era: { from: '2024-01' }, escalate: { at: 2, to: 'strong' },
      message: 'A "not this, but that" contrast. People use it too, so one is fine. A second one close by is the sign.',
      source: SRC('Language and grammar: Negative parallelisms'),
    },
    {
      id: 'y-rather-than-x', group: 'negative parallelism', sign: '"Y rather than X" contrasts', kind: 'pattern',
      match: [r`\b(?:focus(?:ing|es|ed)? on|emphasi[sz](?:es|ing|ed)?|prioriti[sz](?:es|ing|ed)?) [^.!?\n]{1,60} rather than\b`],
      severity: 'weak', status: 'rising', era: { from: '2025-06' }, escalate: { at: 3, to: 'strong' },
      message: 'A "Y rather than X" contrast. Weak alone.',
      source: SRC('Language and grammar: Negative parallelisms'),
    },

    // ---------- Vocabulary (weak alone, a sign in density) ----------
    {
      id: 'vocab-2023', group: 'AI vocabulary', sign: 'Words ChatGPT overused from 2023', kind: 'words',
      match: ['delve', 'delves', 'delving', 'tapestry', 'testament', 'intricate', 'intricacies', 'interplay', 'meticulous', 'meticulously', 'garner', 'garnered', 'bolstered', 'underscore', 'underscores', 'underscoring', 'vibrant', 'pivotal', 'boasts', 'emphasizing', 'enduring', 'crucial', 'valuable', 'landscape of'],
      severity: 'weak', status: 'fading', era: { from: '2023-01', to: '2025-01' }, models: ['GPT-4'],
      message: 'A word that was heavily overused by models from 2023. Fading, because models stopped using it.',
      source: SRC('Language and grammar: High density of "AI vocabulary" words'),
    },
    {
      id: 'vocab-2024', group: 'AI vocabulary', sign: 'Words models overused from mid 2024', kind: 'words',
      match: ['align with', 'aligns with', 'aligned with', 'bolster', 'enhance', 'enhances', 'enhancing', 'fostering', 'foster', 'highlighting', 'showcasing', 'showcases', 'showcase', 'additionally', 'robust', 'deep dive', 'seamless', 'seamlessly', 'cutting edge', 'game changer', 'multifaceted'],
      severity: 'weak', status: 'active', era: { from: '2024-06', to: '2026-06' }, models: ['GPT-4o', 'GPT-5'],
      message: 'A word models overuse. One is nothing, several close together is the sign.',
      source: SRC('Language and grammar: High density of "AI vocabulary" words'),
    },
    {
      id: 'vocab-2026-candidates', group: 'AI vocabulary', sign: 'Words reported for newer models', kind: 'words',
      match: ['clearer', 'dependable', 'echoed', 'leverage', 'prioritize', 'quietly', 'steady', 'universally'],
      severity: 'weak', status: 'candidate', era: { from: '2026-06' },
      message: 'Reported for models from mid 2026, from one source marked unreliable. Not matched by default.',
      source: SRC('Language and grammar: High density of "AI vocabulary" words (mid 2026 list)'),
    },
    {
      id: 'sentence-initial-additionally', group: 'AI vocabulary', sign: '"Additionally," opening a sentence', kind: 'pattern',
      match: [r`(?:^|[.!?]\s+)Additionally,`],
      severity: 'weak', status: 'fading', era: { from: '2023-01', to: '2025-01' }, escalate: { at: 2, to: 'strong' },
      message: '"Additionally," at the start of a sentence, more than once. People do write it, but not twice in a short text.',
      source: SRC('Language and grammar: High density of "AI vocabulary" words'),
    },

    // ---------- Older signs (fading), kept so old text is understood ----------
    {
      id: 'promotional-tone', group: 'promotional tone', sign: 'Travel guide or press release wording', kind: 'pattern',
      match: [r`\bnestled in the heart of\b`, r`\bin the heart of\b`, r`\b(?:rich|diverse) (?:cultural )?(?:heritage|tapestry|array)\b`, r`\bnatural beauty\b`, r`\bgroundbreaking\b`, r`\brenowned for\b`, r`\bcommitment to (?:excellence|quality|innovation|sustainability)\b`, r`\bdiverse array of\b`],
      severity: 'weak', status: 'fading', era: { from: '2023-01', to: '2025-06' }, escalate: { at: 2, to: 'strong' },
      message: 'Promotional wording. Older models did this a lot, newer ones mostly do not.',
      source: SRC('Historical indicators: Promotional and advertisement-like language'),
    },
    {
      id: 'section-summary', group: 'formulaic endings', sign: 'A paragraph that opens by announcing its own summary', kind: 'pattern',
      match: [r`(?:^|[.!?\n]\s*)(?:In summary|In conclusion|To summari[sz]e|Overall),`],
      severity: 'weak', status: 'fading', era: { from: '2023-01', to: '2025-01' }, escalate: { at: 2, to: 'strong' },
      message: 'Announces a summary, then repeats what was just said.',
      source: SRC('Historical indicators: Section summaries'),
    },
    {
      id: 'spaced-em-dash', group: 'punctuation', sign: 'Long dashes joining parts of a sentence', kind: 'pattern',
      // Only a dash between words on one line. A dash that opens a line or fills a table cell is not prose.
      match: [r`(?<=[\p{L}\p{N})\]"'’”%])[ \t]?—[ \t]?(?=[\p{L}\p{N}("'‘“$€£₦])`],
      severity: 'weak', status: 'fading', era: { from: '2022-11', to: '2026-09' },
      message: 'A long dash. A common sign until about September 2026, when newer models were tuned to avoid it, so one says little. A comma or a full stop usually reads better.',
      source: SRC('Historical indicators: Overuse of em dashes'),
      fix: { kind: 'replace-map', map: { ' — ': ', ', '—': ', ', '— ': ', ', ' —': ', ' } },
    },

    // ---------- Habits catalogued by open humanizer projects (new in 0.2.0) ----------
    // The ideas come from the pattern lists of brandonwise/humanizer and Aboudjem/humanizer-skill (both MIT).
    // The expressions and wording are Chisel's own. Their scores and their tricks for passing detectors are not used.
    {
      id: 'sycophantic-opener', group: 'chat leftovers', sign: 'Praise for the question before answering it', kind: 'pattern',
      match: [r`(?:^|\n)\s*(?:Great|Excellent|Fantastic|Good) (?:question|point)[!.]`, r`\bthat(?:'|’)s (?:a|an) (?:great|excellent|fantastic|wonderful) (?:question|point|observation)\b`],
      severity: 'strong', status: 'active', era: { from: '2023-01' },
      message: 'The chatbot complimenting its user. Cut it and start with the answer.',
      source: HUM('Sycophantic tone'),
    },
    {
      id: 'reasoning-residue', group: 'chat leftovers', sign: 'The model thinking out loud, left in the text', kind: 'pattern',
      match: [r`\blet(?:'|’)s think (?:this )?(?:through )?step[- ]by[- ]step\b`, r`(?:^|\n)\s*(?:Okay|Alright), (?:so )?let me (?:think|work)\b`, r`\bwait, let me (?:reconsider|re-?check|think)\b`],
      severity: 'strong', status: 'active', era: { from: '2024-09' },
      message: 'Working notes from the model, pasted with the answer.',
      source: HUM('Reasoning chain artifacts'),
    },
    {
      id: 'assistant-offer', group: 'chat leftovers', sign: 'An offer of help or an overview, as a chatbot words it', kind: 'pattern',
      match: [r`\bI(?:'|’)d be happy to (?:help|assist)\b`, r`\bhere(?:'s|’s| is) (?:an overview|a breakdown|a quick (?:overview|rundown)) of\b`, r`\bfeel free to ask\b`],
      severity: 'weak', status: 'active', era: { from: '2023-01' }, escalate: { at: 2, to: 'strong' },
      message: 'Reads like a chat reply. People write this in messages too, so once is weak.',
      source: HUM('Chatbot artifacts'),
    },
    {
      id: 'announced-content', group: 'signposting', sign: 'Announcing what the text is about to do', kind: 'pattern',
      match: [
        r`\blet(?:'|’)s (?:dive (?:in|into|deeper)|delve into|break (?:it|this) down|take a (?:closer|deeper) look)\b`, r`\bin this (?:article|post|guide|blog|section),? we(?:'ll| will|’ll) (?:explore|delve|dive|discuss|examine|look)\b`,
        r`\bhere(?:'|’)s (?:what|everything) you need to know\b`, r`\bwithout further ado\b`,
      ],
      severity: 'weak', status: 'active', era: { from: '2023-01' }, escalate: { at: 2, to: 'strong' },
      message: 'Says what is coming instead of saying it. Delete the line and begin.',
      source: HUM('Collaborative communication leaking'),
    },
    {
      id: 'engagement-hook', group: 'signposting', sign: 'A staged pause before the point', kind: 'pattern',
      match: [r`\b(?:the (?:kicker|best part|catch|twist|brutal truth|bottom line)|the result)\?`, r`\b(?:but )?here(?:'|’)s (?:the thing|the kicker|the catch|why (?:that|this|it) matters)\b`, r`\bsound familiar\?`, r`\blet that sink in\b`],
      severity: 'weak', status: 'active', era: { from: '2024-06' }, escalate: { at: 2, to: 'strong' },
      message: 'A sales style pause. State the point.',
      source: HUM('Infomercial engagement hooks'),
    },
    {
      id: 'authority-opener', group: 'signposting', sign: 'Claiming to reveal what really matters', kind: 'pattern',
      match: [r`(?:^|[.!?]\s+)At its core,`, r`\bthe real question is\b`, r`\bmake no mistake\b`, r`\bwhat (?:this|it) really (?:means|comes down to) is\b`],
      severity: 'weak', status: 'active', era: { from: '2024-01' }, escalate: { at: 2, to: 'strong' },
      message: 'Sets itself up as the deeper truth. Say the claim and what supports it.',
      source: HUM('Persuasive authority tropes'),
    },
    {
      id: 'worth-noting', group: 'hedging disclaimers', sign: 'Telling the reader that something is worth noting', kind: 'pattern',
      match: [r`\bit(?:'s|’s| is) (?:also )?(?:worth (?:noting|mentioning)|important to (?:note|remember|understand|recognize|recognise))\b`],
      severity: 'weak', status: 'active', era: { from: '2023-01' }, escalate: { at: 2, to: 'strong' },
      message: 'If it is worth noting, note it. The phrase adds nothing.',
      source: HUM('Filler phrases'),
    },
    {
      id: 'stacked-hedge', group: 'hedging disclaimers', sign: 'Two hedges on one claim', kind: 'pattern',
      match: [r`\b(?:could|may|might|can) (?:potentially|possibly|perhaps)\b`, r`\b(?:it )?(?:could|might) (?:potentially |possibly )?be argued that\b`],
      severity: 'weak', status: 'active', era: { from: '2023-01' }, escalate: { at: 2, to: 'strong' },
      message: 'The claim is hedged twice. Keep one word of doubt.',
      source: HUM('Excessive hedging'),
    },
    {
      id: 'wordy-filler', group: 'filler', sign: 'A long phrase where one word would do', kind: 'pattern',
      match: [r`\bdue to the fact that\b`, r`\bat this point in time\b`, r`\bin the event that\b`, r`\bfirst and foremost\b`],
      severity: 'weak', status: 'active', era: { from: '2022-11' },
      message: 'Padding that people write too. Shorten it.',
      source: HUM('Filler phrases'),
      fix: { kind: 'replace-map', map: { 'due to the fact that': 'because', 'at this point in time': 'now', 'in the event that': 'if', 'first and foremost': 'first' } },
    },
    {
      id: 'todays-world', group: 'inflated significance', sign: 'Opening on "today\'s fast paced world"', kind: 'pattern',
      match: [r`\bin (?:today(?:'|’)s|our|this) (?:fast[- ]paced|digital|ever[- ](?:evolving|changing)|rapidly (?:evolving|changing)|interconnected) (?:world|age|era|landscape|society)\b`],
      severity: 'strong', status: 'active', era: { from: '2022-11' },
      message: 'A stock opening that fits any subject. Start with yours.',
      source: HUM('Significance inflation'),
    },
    {
      id: 'upbeat-ending', group: 'formulaic endings', sign: 'A cheerful ending with nothing in it', kind: 'pattern',
      match: [r`\bexciting times (?:lie|are) ahead\b`, r`\bthe possibilities are (?:truly )?endless\b`, r`\bjourney towards? excellence\b`, r`\bonly time will tell\b`, r`\bpoised for (?:growth|success|greatness)\b`],
      severity: 'weak', status: 'active', era: { from: '2023-01' }, escalate: { at: 2, to: 'strong' },
      message: 'An upbeat close that states no plan or fact. Say what happens next, or stop earlier.',
      source: HUM('Generic conclusions'),
    },
    {
      id: 'either-reader', group: 'formulaic endings', sign: '"Whether you are a this or a that"', kind: 'pattern',
      match: [r`\bwhether you(?:'re|’re| are) an? [^.,!?\n]{2,40}\bor\b`],
      severity: 'weak', status: 'active', era: { from: '2023-06' }, escalate: { at: 2, to: 'strong' },
      message: 'Addresses every reader at once. Name the one you mean.',
      source: HUM('Paragraph closing "whether" summaries'),
    },
    {
      id: 'vocab-wider', group: 'AI vocabulary', sign: 'Further words models lean on', kind: 'words',
      match: ['nuanced', 'paradigm', 'transformative', 'leveraging', 'synergy', 'holistic', 'streamline', 'elucidate', 'cornerstone', 'reimagine', 'empower', 'harness', 'realm', 'poised', 'myriad'],
      severity: 'weak', status: 'active', era: { from: '2023-06' },
      message: 'A word models overuse. One is nothing, several close together is the sign.',
      source: HUM('AI vocabulary'),
    },
    {
      id: 'bold-lead-list', group: 'style', sign: 'A list where every entry opens with a bold label', kind: 'pattern',
      match: [r`(?:^|\n)[ \t]*(?:[-*+]|\d+\.) \*\*[^*\n]{1,60}(?::\*\*|\*\*:)`],
      severity: 'weak', status: 'active', era: { from: '2023-01' }, appliesTo: ['markdown'],
      message: 'Bold labels on list entries. Documentation does this on purpose, so it stays weak.',
      source: HUM('Inline header lists'),
    },
    {
      id: 'invisible-characters', group: 'tool residue', sign: 'Invisible characters inside the text', kind: 'pattern',
      match: [r`(?<=[A-Za-z0-9.,;:!? ])[​⁠](?=[A-Za-z0-9.,;:!? ])`],
      severity: 'weak', status: 'active', era: { from: '2023-01' }, escalate: { at: 3, to: 'strong' },
      message: 'A character you cannot see. It comes from copying, or from a tool that hides marks in text.',
      source: HUM('Unicode obfuscation'),
      fix: { kind: 'strip' },
    },
  ],
  // What the field guide says does NOT work as evidence. Chisel never flags these. They are listed so the docs and the tool can say so.
  ineffective: [
    'Correct grammar or polished prose', 'A mix of casual and formal wording', 'Prose that sounds bland or robotic', 'Fancy, academic or formal words as such',
    'Transition words on their own', 'Text with citations in it', 'A change of writing style between two pieces of text',
  ],
  caveats: [
    'Detection tools and your own judgment are both unreliable. A flag is a reason to look, not a finding about who wrote the text.',
    'Do not fix only the signs. Many point to problems (invented citations, empty claims) that remain after the wording is changed.',
    'Word lists decay within months as models change. Check generatedAt before you rely on this pack.',
  ],
  // Kinds of English whose ordinary words overlap with what models overuse, as measured by scripts/varieties.mjs on news from
  // before 2022 (baseline/regional.json). A word is listed when it is in at least 3% of that kind of English's articles and at least
  // twice as common there as in American and British news. Only kinds of English with a word that qualified are listed: Nigerian and
  // Kenyan news were measured too, and none of the listed words qualified there. Business email and letters are not measured yet.
  varieties: {
    ghanaian: {
      name: 'Ghanaian English',
      words: ['enhance'],
      evidence: 'Measured 2026-12-21 on 73 news articles from Graphic Online, Citi Newsroom and MyJoyOnline (2018 to 2021): "enhance" in 8.2% of them, in none of 69 American and British articles.',
    },
    indian: {
      name: 'Indian English',
      words: ['highlighting'],
      evidence: 'Measured 2026-12-21 on 62 news articles from The Hindu, The Indian Express and Mint (2018 to 2021): "highlighting" in 4.8% of them, in none of 69 American and British articles.',
    },
  },
};
