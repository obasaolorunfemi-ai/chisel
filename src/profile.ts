/* Profiles: a house style as data. A banned phrase list, and constructions allowed a fixed number of times ("X is not Y. It is Z." at most once).
   This is the shape a brand profile already has in most editorial tools, so a team brings its own. */
import type { Finding, Severity } from './types.js';

export interface ProfileConstruction {
  id: string;
  /** A regular expression source, matched case insensitively. */
  pattern: string;
  /** How many are allowed. The ones after that are flagged. Default 0. */
  max?: number;
  message?: string;
  /** What the finding is called. Default: how many times the construction is allowed in this style. */
  sign?: string;
  /** How the finding counts. Default strong, so a broken house rule fails the check. Advice that should not fail it uses weak. */
  severity?: Severity;
  /** Read capitals as capitals. By default a pattern matches both. */
  caseSensitive?: boolean;
}
export interface Profile {
  name: string;
  /** Whole phrases. "unleash" matches the word "unleash" and not "unleashed". */
  banned?: string[];
  /** Phrases that match wherever a word starts with them, so "unleash" also matches "unleashed" and "empower" matches "empowering".
   *  This is how most editorial banned lists already behave (a plain substring test), and it keeps a list that moves here from doing less. */
  bannedStarts?: string[];
  constructions?: ProfileConstruction[];
}

/** Joins house styles into one. Phrases are added together without repeats, and a construction with the same id is replaced by the later one. */
export function mergeProfiles(name: string, ...profiles: Profile[]): Profile {
  const uniq = (xs: string[]) => { const seen = new Set<string>(); return xs.filter((x) => { const k = x.trim().toLowerCase(); if (!k || seen.has(k)) return false; seen.add(k); return true; }); };
  const constructions = new Map<string, ProfileConstruction>();
  for (const p of profiles) for (const c of p.constructions ?? []) constructions.set(c.id, c);
  return {
    name,
    banned: uniq(profiles.flatMap((p) => p.banned ?? [])),
    bannedStarts: uniq(profiles.flatMap((p) => p.bannedStarts ?? [])),
    constructions: [...constructions.values()],
  };
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function profileFindings(text: string, profile: Profile, at: (offset: number) => { line: number; column: number }): Finding[] {
  const out: Finding[] = [];
  const push = (id: string, sign: string, message: string, start: number, end: number, severity: Severity = 'strong') => {
    const w = at(start);
    // A profile can come from a JSON file, so a severity Chisel does not know counts as strong.
    if (severity !== 'weak' && severity !== 'unambiguous') severity = 'strong';
    out.push({ origin: 'profile', ruleId: `${profile.name}:${id}`, group: 'house style', sign, severity, status: 'profile', start, end, text: text.slice(start, end), line: w.line, column: w.column, message, fixable: false });
  };
  const phrases: [string, boolean][] = [...(profile.banned ?? []).map((p): [string, boolean] => [p, false]), ...(profile.bannedStarts ?? []).map((p): [string, boolean] => [p, true])];
  const done = new Set<string>();
  for (const [phrase, starts] of phrases) {
    if (!phrase.trim()) continue;
    const key = `${starts}:${phrase.trim().toLowerCase()}`;
    if (done.has(key)) continue;
    done.add(key);
    const body = esc(phrase.trim()).replace(/\s+/g, '\\s+');
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${body}${starts ? '' : '(?![\\p{L}\\p{N}])'}`, 'giu');
    for (let m = re.exec(text); m; m = re.exec(text)) push(`banned:${phrase.trim().toLowerCase()}`, `Banned by the ${profile.name} style`, `"${phrase.trim()}" is on this style's banned list.`, m.index, m.index + m[0].length);
  }
  for (const c of profile.constructions ?? []) {
    const re = new RegExp(c.pattern, c.caseSensitive ? 'gu' : 'giu');
    const max = c.max ?? 0;
    let n = 0;
    for (let m = re.exec(text); m; m = re.exec(text)) {
      if (m[0].length === 0) { re.lastIndex++; continue; }
      n++;
      if (n > max) push(c.id, c.sign ?? `Used more than ${max} ${max === 1 ? 'time' : 'times'} in the ${profile.name} style`, c.message ?? `This construction is allowed ${max} ${max === 1 ? 'time' : 'times'} in this style, and this is number ${n}.`, m.index, m.index + m[0].length, c.severity);
    }
  }
  return out;
}
