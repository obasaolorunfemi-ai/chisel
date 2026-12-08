/* Rules: the signs a rulepack describes, found in text. No network, no model, deterministic, safe to run on private text.
   A flag is a reason to look. It says nothing about who wrote the text, and Chisel never gives a "human score". */
import { DEFAULT_PACK } from './defaultpack.js';
import { packInfo } from './pack.js';
import { profileFindings } from './profile.js';
import type { Finding, Report, Rule, RuleStatus, Rulepack, Severity, TextFormat } from './types.js';
import type { Profile } from './profile.js';

export const DEFAULT_INCLUDE: RuleStatus[] = ['rising', 'active', 'fading'];
const MAX_CHARS = 2_000_000;
const RANK: Record<Severity, number> = { weak: 0, strong: 1, unambiguous: 2 };

export interface LintOptions {
  pack?: Rulepack;
  /** `markdown` (default) allows Markdown marks. `plain` flags them as chat leftovers. */
  format?: TextFormat;
  profile?: Profile;
  /** Which rule statuses to apply. Default rising, active and fading. Retired and candidate rules are off unless you list them. */
  include?: RuleStatus[];
  /** Skip rules for signs that did not exist yet at this month (YYYY-MM) or date. Use it to lint old text. */
  asOf?: string | Date;
  /** Leave code blocks and inline code alone. Default true for Markdown. */
  ignoreCode?: boolean;
  /** Days after `generatedAt` that the pack counts as stale. Default 45. */
  staleAfterDays?: number;
  now?: Date;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const compiled = new WeakMap<Rule, RegExp[]>();
function regexesFor(rule: Rule): RegExp[] {
  const hit = compiled.get(rule);
  if (hit) return hit;
  let res: RegExp[];
  if (rule.kind === 'words') {
    const alt = rule.match.map((w) => esc(w).replace(/\s+/g, '\\s+')).join('|');
    res = [new RegExp(`(?<![\\p{L}\\p{N}])(?:${alt})(?![\\p{L}\\p{N}])`, 'giu')];
  } else {
    res = rule.match.map((m) => new RegExp(m, 'giu'));
  }
  compiled.set(rule, res);
  return res;
}

/** Replaces code with spaces of the same length, so offsets still point into the original text. */
function maskCode(text: string): string {
  const blank = (m: string) => m.replace(/[^\n]/g, ' ');
  return text.replace(/```[\s\S]*?```/g, blank).replace(/~~~[\s\S]*?~~~/g, blank).replace(/`[^`\n]+`/g, blank);
}

function lineIndex(text: string) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
  return (offset: number) => {
    let lo = 0, hi = starts.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid]! <= offset) lo = mid; else hi = mid - 1; }
    return { line: lo + 1, column: offset - starts[lo]! + 1 };
  };
}

const monthOf = (d: string | Date): string => (typeof d === 'string' ? d.slice(0, 7) : d.toISOString().slice(0, 7));

export function countWords(text: string): number { return (text.match(/[\p{L}\p{N}][\p{L}\p{N}'’]*/gu) ?? []).length; }

/** Runs one rule over the text and returns its hits, merged where they overlap. */
function hitsOf(rule: Rule, scan: string): { start: number; end: number }[] {
  const spans: { start: number; end: number }[] = [];
  for (const re of regexesFor(rule)) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(scan))) {
      if (m[0].length === 0) { re.lastIndex++; continue; }
      let start = m.index, end = m.index + m[0].length;
      // A pattern may begin with a line break or sentence end so that it can anchor; do not report that part.
      const lead = /^(?:[.!?]\s+|\s+(?![\s\u2014\u2013]))/.exec(m[0]);
      if (lead && lead[0].length < m[0].length) start += lead[0].length;
      spans.push({ start, end });
    }
  }
  spans.sort((a, b) => a.start - b.start || b.end - a.end);
  const merged: { start: number; end: number }[] = [];
  for (const s of spans) {
    const last = merged[merged.length - 1];
    if (last && s.start < last.end) last.end = Math.max(last.end, s.end);
    else merged.push({ ...s });
  }
  return merged;
}

export function lint(text: string, opts: LintOptions = {}): Report {
  const pack = opts.pack ?? DEFAULT_PACK;
  const format = opts.format ?? 'markdown';
  const include = new Set<RuleStatus>(opts.include ?? DEFAULT_INCLUDE);
  const now = opts.now ?? new Date();
  const warnings: string[] = [];
  let source = String(text ?? '');
  if (source.length > MAX_CHARS) { warnings.push(`The text is ${source.length} characters. Only the first ${MAX_CHARS} were checked.`); source = source.slice(0, MAX_CHARS); }
  const scan = (opts.ignoreCode ?? format === 'markdown') ? maskCode(source) : source;
  const at = lineIndex(source);
  const asOf = opts.asOf ? monthOf(opts.asOf) : null;

  const words = countWords(source);
  // `escalate.at` means that many hits in a short text, and that many per 1000 words in a long one.
  const thousands = Math.max(1, words / 1000);

  const findings: Finding[] = [];
  for (const rule of pack.rules) {
    if (!include.has(rule.status)) continue;
    if (rule.appliesTo && !rule.appliesTo.includes(format)) continue;
    if (asOf && rule.era?.from && rule.era.from > asOf) continue;
    const spans = hitsOf(rule, scan);
    if (!spans.length) continue;
    let severity: Severity = rule.severity;
    if (rule.escalate && spans.length >= rule.escalate.at * thousands && RANK[rule.escalate.to] > RANK[severity]) severity = rule.escalate.to;
    for (const s of spans) {
      const where = at(s.start);
      findings.push({
        origin: 'rule', ruleId: rule.id, group: rule.group, sign: rule.sign, severity, status: rule.status,
        start: s.start, end: s.end, text: source.slice(s.start, s.end), line: where.line, column: where.column,
        message: rule.message, fixable: !!rule.fix,
      });
    }
  }

  // AI vocabulary only means something in numbers: a few distinct words close together. Below that the hits stay weak.
  const vocab = findings.filter((f) => f.group === 'AI vocabulary');
  const distinctWords = new Set(vocab.map((f) => f.text.toLowerCase().replace(/\s+/g, ' ')));
  const perThousand = words ? Math.round((vocab.length / words) * 10000) / 10 : 0;
  if (distinctWords.size >= 3 && perThousand >= 6) {
    for (const f of vocab) if (RANK[f.severity] < RANK.strong) {
      f.severity = 'strong';
      f.message = `${f.message} This text uses ${distinctWords.size} different words from this list (${perThousand} per 1000 words), which is the sign.`;
    }
  }

  if (opts.profile) findings.push(...profileFindings(source, opts.profile, at));

  findings.sort((a, b) => a.start - b.start || RANK[b.severity] - RANK[a.severity]);
  const counts = { unambiguous: 0, strong: 0, weak: 0 };
  for (const f of findings) counts[f.severity]++;
  const info = packInfo(pack, { now, staleAfterDays: opts.staleAfterDays });
  if (info.stale) warnings.push(`The rulepack was built ${info.ageDays} days ago. Signs change within months, so refresh it.`);

  const ok = counts.unambiguous === 0 && counts.strong === 0;
  const parts = [counts.unambiguous && `${counts.unambiguous} unambiguous`, counts.strong && `${counts.strong} strong`, counts.weak && `${counts.weak} weak`].filter(Boolean).join(', ');
  const summary = findings.length
    ? `${findings.length} ${findings.length === 1 ? 'sign' : 'signs'} found (${parts}). A sign is a reason to look at the wording, not a finding about who wrote it.`
    : 'No signs found in the rules checked. That does not mean a person wrote it.';
  return {
    ok, summary, comparedWith: `the signs in ${pack.name} ${pack.version} (built ${pack.generatedAt.slice(0, 10)})`,
    findings, counts, vocabulary: { distinct: distinctWords.size, hits: vocab.length, perThousand }, words, pack: info, warnings,
  };
}
