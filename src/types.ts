export type Severity = 'unambiguous' | 'strong' | 'weak';
export type RuleStatus = 'rising' | 'active' | 'fading' | 'retired' | 'candidate';
export type TextFormat = 'plain' | 'markdown';

export interface RuleSource { name: string; section: string; license?: string; url?: string }

export type FixSpec =
  | { kind: 'strip' }
  | { kind: 'strip-markdown' }
  | { kind: 'strip-query-param'; params: string[] }
  | { kind: 'replace-map'; map: Record<string, string> };

export interface Rule {
  id: string;
  group: string;
  /** What the sign is, in plain words. */
  sign: string;
  /** `words`: literal words or phrases, matched whole. `pattern`: regular expressions (case insensitive, Unicode). */
  kind: 'words' | 'pattern';
  match: string[];
  severity: Severity;
  status: RuleStatus;
  /** Months, as YYYY-MM, when the sign was common. Informational, and used with `asOf`. */
  era?: { from?: string; to?: string };
  models?: string[];
  /** Raise to `to` once the text has at least `at` hits of this rule (per 1000 words, in a longer text). */
  escalate?: { at: number; to: Severity };
  /** Only apply when the text is in one of these formats. */
  appliesTo?: TextFormat[];
  message: string;
  source: RuleSource;
  fix?: FixSpec;
}

export interface Rulepack {
  schema: 1;
  name: string;
  version: string;
  /** ISO time the pack was built. Chisel warns when this is old. */
  generatedAt: string;
  sources?: { name: string; revision?: number | string; retrieved?: string }[];
  models: string[];
  attribution: string;
  rules: Rule[];
  ineffective: string[];
  caveats: string[];
  /** Kinds of English whose ordinary words overlap with what models overuse. Pass `variety` to `lint` and those words stop counting
   *  towards a strong mark. Optional: a pack without it still works, and older versions of Chisel ignore it. */
  varieties?: Record<string, Variety>;
  /** `sha256:` plus the hex digest of the canonical JSON of the pack without this field. */
  hash?: string;
  /** Optional detached signature over `hash`, checked by a `verify` hook you supply. */
  signature?: string;
}

/** A kind of English, and what is ordinary in it that a rule would otherwise count against the writer. */
export interface Variety {
  /** In plain words, for messages: "Nigerian English". */
  name: string;
  /** Words from the AI vocabulary lists that are ordinary in this kind of English. They stay marked as weak and never count towards a strong mark. */
  words: string[];
  /** Rules that are never raised to strong for this kind of English, whatever the count. */
  noEscalate?: string[];
  /** How the list was found: the measurement, and any published account. */
  evidence: string;
  /** How many passages of human writing from before 2022 were measured. */
  passages?: number;
  /** In how many of those passages each AI vocabulary word was found. Words found in none are left out. */
  seen?: Record<string, number>;
}

export interface Finding {
  /** `rule`, `profile` or `judge`. */
  origin: 'rule' | 'profile' | 'judge';
  ruleId: string;
  group: string;
  sign: string;
  severity: Severity;
  status: RuleStatus | 'profile' | 'judge';
  /** Character offsets into the text you passed, and the exact text there. */
  start: number;
  end: number;
  text: string;
  line: number;
  column: number;
  message: string;
  /** True when the rule has a deterministic fix. */
  fixable: boolean;
}

export interface PackInfo { name: string; version: string; generatedAt: string; ageDays: number; stale: boolean; rules: number; hash?: string }

export interface Report {
  /** True when nothing unambiguous or strong was found. This is not a measure of who wrote the text. */
  ok: boolean;
  summary: string;
  /** What the text was compared against, in plain words. */
  comparedWith: string;
  findings: Finding[];
  counts: { unambiguous: number; strong: number; weak: number };
  /** Distinct AI vocabulary words per 1000 words, and the number of those words. */
  vocabulary: { distinct: number; hits: number; perThousand: number };
  words: number;
  /** The kind of English the text was read as, when one was given. */
  variety?: { id: string; name: string };
  /** How many marks were left out because the person dismissed them. Absent when none were. */
  dismissed?: number;
  pack: PackInfo;
  warnings: string[];
}
