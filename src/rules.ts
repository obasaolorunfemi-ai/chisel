/* Rules: the signs a rulepack describes, found in text. No network, no model, deterministic, safe to run on private text.
   A flag is a reason to look. It says nothing about who wrote the text, and Chisel never gives a "human score". */
import { DEFAULT_PACK } from './defaultpack.js';
import { dismissedBy, type Dismissal } from './dismiss.js';
import { stemOf, type OwnWriting } from './own.js';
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
  /** The kind of English the text is written in, such as `nigerian`, from the pack's `varieties`. Words that are ordinary in it
   *  are still shown as weak, but never count towards a strong mark. Several may be given, for a writer who uses more than one. */
  variety?: string | string[];
  /** Marks this person has said are normal for them, from `createDismissals`. They are left out, and count towards nothing.
   *  Unambiguous signs cannot be dismissed. */
  dismissed?: readonly Dismissal[];
  /** What this person's own earlier writing showed, from `learnFrom`. Its words and habits are still shown, but only as weak,
   *  and never count towards a strong mark. Unambiguous signs are not affected. */
  own?: OwnWriting | null;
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
      const lead = /^(?:[.!?]\s+|\s+(?![\s\u2014\u2013]|--))/.exec(m[0]);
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

  // The kind of English the writer uses. What is ordinary in it is not counted against them.
  const asked = [opts.variety ?? []].flat().map((v) => String(v).trim().toLowerCase()).filter(Boolean);
  const known = asked.filter((v) => pack.varieties?.[v]);
  for (const v of asked) if (!known.includes(v)) warnings.push(`This rulepack has no measurements for the variety "${v}", so the text was read without one. Known: ${Object.keys(pack.varieties ?? {}).join(', ') || 'none'}.`);
  const chosen = known.map((v) => pack.varieties![v]!);
  const ordinary = new Map<string, string>();
  for (const v of chosen) for (const w of v.words) if (!ordinary.has(w.toLowerCase())) ordinary.set(w.toLowerCase(), v.name);
  const noEscalate = new Set(chosen.flatMap((v) => v.noEscalate ?? []));
  const norm = (t: string) => t.toLowerCase().replace(/\s+/g, ' ');

  const ownWords = new Set((opts.own?.words ?? []).map(stemOf));
  const ownRules = new Set(opts.own?.rules ?? []);

  const isDismissed = dismissedBy(opts.dismissed);
  let dismissed = 0;

  const findings: Finding[] = [];
  for (const rule of pack.rules) {
    if (!include.has(rule.status)) continue;
    if (rule.appliesTo && !rule.appliesTo.includes(format)) continue;
    if (asOf && rule.era?.from && rule.era.from > asOf) continue;
    // Dismissed wording goes before anything is counted, so it cannot push the rest up to a strong mark.
    const all = hitsOf(rule, scan);
    const spans = all.filter((s) => !isDismissed(rule.id, source.slice(s.start, s.end), rule.severity));
    dismissed += all.length - spans.length;
    if (!spans.length) continue;
    let severity: Severity = rule.severity;
    const habit = ownRules.has(rule.id) && severity !== 'unambiguous';
    if (habit) severity = 'weak';
    if (rule.escalate && !habit && !noEscalate.has(rule.id) && spans.length >= rule.escalate.at * thousands && RANK[rule.escalate.to] > RANK[severity]) severity = rule.escalate.to;
    for (const s of spans) {
      const where = at(s.start);
      findings.push({
        origin: 'rule', ruleId: rule.id, group: rule.group, sign: rule.sign, severity, status: rule.status,
        start: s.start, end: s.end, text: source.slice(s.start, s.end), line: where.line, column: where.column,
        message: habit ? `${rule.message} You do this in your own earlier writing too, so it does not count as a strong sign here.` : rule.message, fixable: !!rule.fix,
      });
    }
  }

  // AI vocabulary only means something in numbers: a few distinct words close together. Below that the hits stay weak.
  // A word that is ordinary in the writer's kind of English is shown, says so, and is left out of the count.
  const allVocab = findings.filter((f) => f.group === 'AI vocabulary');
  const yours = (f: Finding) => ownRules.has(f.ruleId) || ownWords.has(stemOf(f.text));
  for (const f of allVocab) {
    if (yours(f)) {
      f.severity = 'weak';
      if (!ownRules.has(f.ruleId)) f.message = `${f.message} You use this word in your own earlier writing, so it does not count towards a strong mark here.`;
      continue;
    }
    const where = ordinary.get(norm(f.text));
    if (where) { f.severity = 'weak'; f.message = `${f.message} It is an ordinary word in ${where}, so it does not count towards a strong mark here.`; }
  }
  const vocab = allVocab.filter((f) => !yours(f) && !ordinary.has(norm(f.text)));
  const distinctWords = new Set(vocab.map((f) => norm(f.text)));
  const perThousand = words ? Math.round((vocab.length / words) * 10000) / 10 : 0;
  if (distinctWords.size >= 3 && perThousand >= 6) {
    // Without a variety, say when some of the words are ordinary in a kind of English the pack has measured.
    const elsewhere = new Set<string>();
    if (!chosen.length) for (const v of Object.values(pack.varieties ?? {})) if (v.words.some((w) => distinctWords.has(w.toLowerCase()))) elsewhere.add(v.name);
    const also = elsewhere.size ? ` Some of these words are ordinary in ${[...elsewhere].join(', ')}. If the writer's English is one of those, check again with that variety and they will not count.` : '';
    for (const f of vocab) if (RANK[f.severity] < RANK.strong) {
      f.severity = 'strong';
      f.message = `${f.message} This text uses ${distinctWords.size} different words from this list (${perThousand} per 1000 words), which is the sign.${also}`;
    }
  }

  if (opts.profile) {
    const all = profileFindings(source, opts.profile, at);
    const shown = all.filter((f) => !isDismissed(f.ruleId, f.text, f.severity));
    dismissed += all.length - shown.length;
    findings.push(...shown);
  }

  findings.sort((a, b) => a.start - b.start || RANK[b.severity] - RANK[a.severity]);
  const counts = { unambiguous: 0, strong: 0, weak: 0 };
  for (const f of findings) counts[f.severity]++;
  const info = packInfo(pack, { now, staleAfterDays: opts.staleAfterDays });
  if (info.stale) warnings.push(`The rulepack was built ${info.ageDays} days ago. Signs change within months, so refresh it.`);

  const ok = counts.unambiguous === 0 && counts.strong === 0;
  const parts = [counts.unambiguous && `${counts.unambiguous} unambiguous`, counts.strong && `${counts.strong} strong`, counts.weak && `${counts.weak} weak`].filter(Boolean).join(', ');
  const left = dismissed ? ` ${dismissed} more ${dismissed === 1 ? 'was' : 'were'} left out because you dismissed ${dismissed === 1 ? 'it' : 'them'}.` : '';
  const summary = (findings.length
    ? `${findings.length} ${findings.length === 1 ? 'sign' : 'signs'} found (${parts}). A sign is a reason to look at the wording, not a finding about who wrote it.`
    : 'No signs found in the rules checked. That does not mean a person wrote it.') + left;
  const read = chosen.length ? `, read as ${chosen.map((v) => v.name).join(' and ')}` : '';
  return {
    ok, summary, comparedWith: `the signs in ${pack.name} ${pack.version} (built ${pack.generatedAt.slice(0, 10)})${read}`,
    findings, counts, vocabulary: { distinct: distinctWords.size, hits: vocab.length, perThousand }, words,
    ...(chosen.length ? { variety: { id: known.join('+'), name: chosen.map((v) => v.name).join(' and ') } } : {}),
    ...(dismissed ? { dismissed } : {}),
    pack: info, warnings,
  };
}
