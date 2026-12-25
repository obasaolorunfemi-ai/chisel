/* A ready made house style for marketing and fintech writing: the phrases and constructions an editorial team usually bans.
   It exists so that a team moving a hard coded banned list into Chisel starts with the same coverage, not an empty profile.
   It is a starting point, written as data (see Profile), and a team adds its own phrases with marketingStyle({ banned: [...] }). */
import type { Profile, ProfileConstruction } from './profile.js';

/** Stock marketing phrases. Matched wherever a word starts with them, so "unleash" also catches "unleashed" and "seamless" catches "seamlessly". */
export const MARKETING_BANNED: readonly string[] = [
  "in today's fast-paced world",
  'navigate the complexities',
  'unlock the power',
  'unleash',
  'game-changer',
  'game changer',
  'revolutionise',
  'revolutionize',
  'seamless',
  'robust solution',
  'at the end of the day',
  "it's worth noting that",
  'it is worth noting that',
  'dive in',
  'deep dive',
  'in conclusion',
  'the world of',
  'when it comes to',
  'elevate your',
  'empower businesses',
  'cutting-edge',
  'cutting edge',
  'state-of-the-art',
  'state of the art',
];

/** "X is not Y. It is Z." The first is fine. The shape repeated is the most common sign of generic writing, so the rest are flagged.
 *  Three shapes, joined into one construction so that the count is across all of them. */
const ANTITHESIS_SHAPES: RegExp[] = [
  /\b(?:is|are|was|were|it['’]s|that['’]s|they['’]re|these are|those are)\s+not\s+[^.!?\n]{2,70}[.!?]\s+(?:it|they|that|these|those|the)\b[^.!?\n]{0,70}?\b(?:is|are|['’]s|['’]re)\b/,
  /\bis\s+the\s+same[.;:]\s+[^.!?\n]{2,60}\s+is\s+not\b/,
  /\bnot\s+[^.,!?\n]{2,45}\s+[—–]\s+[^.,!?\n]{2,45}\s+(?:is|are)\b/,
];

/** A percentage taken off an exchange rate ratio is not a depreciation figure, and the phrasing misleads. */
const FX_SHAPES: RegExp[] = [
  /depreciat\w*\s+(?:by\s+)?\d{1,3}(?:\.\d+)?\s?%/,
  /\d{2,3}(?:\.\d+)?\s?%\s+(?:naira\s+)?depreciat/,
];

/** US spellings, with the British form to use. */
const BRITISH: [string, string, string][] = [
  ['fulfill', '\\bfulfill(?:ed|ment|s|ing)?\\b', 'fulfil, fulfilled, fulfilment'],
  ['prioritize', '\\bprioritiz(?:e|ed|es|ing|ation)\\b', 'prioritise'],
  ['organize', '\\borganiz(?:e|ed|es|ing|ation)\\b', 'organise'],
  ['favor', '\\bfavor(?:ed|able|ably|s)?\\b', 'favour'],
  ['labor', '\\blabor\\b', 'labour'],
  ['color', '\\bcolor(?:ed|s|ing)?\\b', 'colour'],
  ['center', '\\bcenter(?:ed|s|ing)?\\b', 'centre'],
  ['analyze', '\\banaly(?:z|zed|zes|zing)\\b', 'analyse'],
  ['defense', '\\bdefen(?:se|seless)\\b', 'defence'],
  ['license', '\\blicen(?:se)\\b', 'licence (the noun)'],
];

/** Every long dash is flagged. Add it to any house style, or use `--no-long-dashes` on the command line. */
export const NO_LONG_DASHES: ProfileConstruction = { id: 'long-dash', pattern: '\\u2014', max: 0, message: 'This style does not use long dashes. Use a comma, a colon or a full stop.' };

export interface MarketingStyleOptions {
  /** The name shown in findings. Default "marketing". */
  name?: string;
  /** Your own banned phrases. They replace the shipped list when `replace` is true, and are added to it otherwise. */
  banned?: string[];
  replace?: boolean;
  /** How many "X is not Y. It is Z." are allowed. Default 1. */
  antithesisCap?: number;
  /** Flag a percentage taken off an exchange rate as a depreciation. Default true. Turn it off for writing that is not about money. */
  fx?: boolean;
  /** Flag US spellings. Default true. Turn it off where the house is American. */
  british?: boolean;
  /** Ban the long dash outright. Default false. */
  noLongDashes?: boolean;
}

export function marketingStyle(o: MarketingStyleOptions = {}): Profile {
  const banned = o.replace ? [...(o.banned ?? [])] : [...MARKETING_BANNED, ...(o.banned ?? [])];
  const constructions: ProfileConstruction[] = [
    { id: 'antithesis', pattern: ANTITHESIS_SHAPES.map((r) => `(?:${r.source})`).join('|'), max: Number.isFinite(o.antithesisCap) ? (o.antithesisCap as number) : 1,
      message: '"X is not Y. It is Z." is allowed a set number of times in this style, and this is one more. Say the point once, directly.' },
  ];
  if (o.fx !== false) constructions.push({ id: 'fx-phrasing', pattern: FX_SHAPES.map((r) => `(?:${r.source})`).join('|'), max: 0,
    message: 'A percentage taken off an exchange rate ratio is not a depreciation figure. Check what was measured and say that instead.' });
  if (o.british !== false) for (const [id, pattern, use] of BRITISH) constructions.push({ id: `us-spelling:${id}`, pattern, max: 0, message: `US spelling. This style is British: use ${use}.` });
  if (o.noLongDashes) constructions.push(NO_LONG_DASHES);
  return { name: o.name ?? 'marketing', bannedStarts: uniq(banned), constructions };
}

function uniq(xs: string[]): string[] { const seen = new Set<string>(); return xs.filter((x) => { const k = x.trim().toLowerCase(); if (!k || seen.has(k)) return false; seen.add(k); return true; }); }

/* A style for writing that American readers will read. It is about audience, not about AI and not about correct English.
   Every item here is correct in the kinds of English that use it, such as Nigerian, Ghanaian, Kenyan, Indian or British English.
   Some American readers take a few of them, "delve" most of all, as a sign that a machine wrote the text. That is their reading,
   not a fact about the writer, so the style is opt in, its findings are weak, and it never makes a check fail. */
const AMERICAN: { id: string; pattern: string; use: string; note?: string }[] = [
  { id: 'delve', pattern: '\\bdelv(?:e|es|ed|ing)\\b', use: '"look at", "go into" or "study"', note: 'Since 2024 many American readers take "delve" as a sign of AI writing, though it is ordinary in Nigerian and other formal English.' },
  { id: 'kindly', pattern: '\\bkindly\\s+(?:send|note|find|revert|confirm|advise|forward|let|share|reply|respond|call|contact|ensure|treat|do)\\b', use: '"please"' },
  { id: 'do-the-needful', pattern: '\\bdo\\s+the\\s+needful\\b', use: 'say what you need done' },
  { id: 'revert', pattern: '\\brevert(?:ing)?\\s+(?:back\\s+)?to\\s+(?:me|us|you|him|her|them)\\b', use: '"reply to" or "get back to"' },
  { id: 'prepone', pattern: '\\bprepon(?:e|ed|es|ing)\\b', use: '"bring forward" or "move up"' },
  { id: 'updation', pattern: '\\bupdation\\b', use: '"update" or "updating"' },
  { id: 'discuss-about', pattern: '\\bdiscuss(?:es|ed|ing)?\\s+about\\b', use: '"discuss" on its own' },
  { id: 'as-at', pattern: '\\bas\\s+at\\s+(?:\\d|today|now|the\\s+end|the\\s+close|january|february|march|april|may|june|july|august|september|october|november|december)', use: '"as of"' },
];

export interface AmericanReadersOptions {
  /** The name shown in findings. Default "american readers". */
  name?: string;
  /** Leave items out by id, for example ["kindly"]. */
  except?: string[];
}

/** Opt in. Marks words and phrases American readers may find unusual, or read as machine written, with the usual American wording.
 *  Findings are weak and say they are about the audience. Nothing here is a sign of AI, and nothing here is wrong English. */
export function americanReaders(o: AmericanReadersOptions = {}): Profile {
  const skip = new Set(o.except ?? []);
  return {
    name: o.name ?? 'american readers',
    constructions: AMERICAN.filter((a) => !skip.has(a.id)).map((a) => ({
      id: a.id, pattern: a.pattern, max: 0, severity: 'weak' as const,
      sign: 'Wording American readers may find unusual',
      message: `${a.note ? `${a.note} ` : ''}This is correct English, and only a choice of audience: for American readers, ${a.use} is the usual wording. It is not a sign of AI.`,
    })),
  };
}

/* Missing punctuation. This is help with the writing and nothing more: people leave out full stops and commas, and models almost never do,
   so a finding here is no sign of AI. That is why it is a style you ask for and not a rule in the pack, and why every finding is weak. */
const W = "[\\p{L}\\p{N}'’\\-]+";
const STARTS = '(?<=^|\\n|[.!?]["”’)]?\\s)';
const SUBJECT = '(?:I|we|they|he|she|it|the|this|these|those|there|our|my|his|her|their)';
const PUNCTUATION: Omit<ProfileConstruction, 'max' | 'severity'>[] = [
  // The last word of a paragraph of ten words or more, unless it is a list entry or an address. Shorter lines are usually headings.
  { id: 'no-end', sign: 'No full stop at the end', caseSensitive: true,
    pattern: `(?<=[ \\t][("“‘]?)[\\p{L}\\p{N}]${W.replace('+', '*')}(?=[ \\t]*(?:\\n[ \\t]*\\n|\\n?\\s*$))(?<=(?:\\S+[ \\t]+){9}\\S+)(?<!(?:^|\\n)[ \\t]*(?:[-*+•#>|]|\\d+[.)])[^\\n]*)`,
    message: 'This paragraph stops without a full stop, a question mark or an exclamation mark.' },
  // The fortieth word in a row with nothing between them. One mark for each stretch.
  { id: 'run-on', sign: 'Forty words with no punctuation', caseSensitive: true,
    pattern: `(?<=(?:^|[^\\p{L}\\p{N}'’\\- \\t])[ \\t]*(?:${W}[ \\t]+){39})${W}`,
    message: 'Forty words have gone by with no comma or full stop. Find where one thought ends, and stop there.' },
  { id: 'opener-comma', sign: 'No comma after an opening word', caseSensitive: true,
    pattern: `${STARTS}(?:However|Therefore|Moreover|Furthermore|Meanwhile|Nevertheless|Consequently|Unfortunately|Fortunately|In addition|For example|For instance|As a result|On the other hand|In conclusion|In fact)(?= ${SUBJECT} )`,
    message: 'An opening word or phrase like this usually takes a comma after it.' },
  { id: 'apostrophe', sign: 'A missing apostrophe',
    pattern: `(?<![\\p{L}\\p{N}@#./'’_-])(?:dont|didnt|doesnt|isnt|wasnt|arent|werent|cant|couldnt|wouldnt|shouldnt|havent|hasnt|hadnt|ive|youre|theyre|weve|thats|whats|theres)(?![\\p{L}\\p{N}@/'’_-]|\\.\\p{L})`,
    message: 'This word is missing its apostrophe.' },
  { id: 'no-space', sign: 'No space after a full stop or comma', caseSensitive: true,
    pattern: '(?<=(?<![\\p{L}\\p{N}./@_-])\\p{L}{2,})(?:[.!?](?=\\p{Lu}\\p{Ll}+(?:[ ,.]|$))|,(?=\\p{L}{2,}(?:[ ,.]|$)))',
    message: 'There is no space after this mark.' },
  { id: 'question', sign: 'A question that ends in a full stop', caseSensitive: true,
    pattern: `(?<=${STARTS}(?:(?:What|Why|How|Where|When|Who) (?:is|are|do|does|did|can|could|should|would|will) (?:I|you|we|they|he|she|it|the|this|my|your|our)|(?:Can|Could|Would|Do|Did|Are|Will) you) [^.?!\\n]{2,200})\\.(?=\\s|$)`,
    message: 'This reads as a question, so it needs a question mark.' },
];

/** Opt in. Points out punctuation that is missing. Never a sign of AI, always weak, and never makes a check fail. */
export function punctuationCheck(o: { name?: string } = {}): Profile {
  return { name: o.name ?? 'punctuation', constructions: PUNCTUATION.map((c) => ({ ...c, max: 0, severity: 'weak' as const, message: `${c.message} Missing punctuation is a slip, not a sign of AI.` })) };
}
