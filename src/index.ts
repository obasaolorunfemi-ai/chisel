import { DEFAULT_PACK } from './defaultpack.js';
import { lint as lintText, type LintOptions } from './rules.js';
import { loadStored, refreshPack, type PackStorage, type RefreshResult, type VerifyOptions } from './pack.js';
import type { Report, Rulepack } from './types.js';

export * from './types.js';
export { lint, countWords, DEFAULT_INCLUDE, type LintOptions } from './rules.js';
export { judge, judgePrompt, locate, JUDGE_SIGNS, type Model, type JudgeResult, type JudgeFlag, type JudgeRequest } from './judge.js';
export { applyFixes, rewrite, factsPreserved, factsOf, type RewriteResult, type AppliedFix, type Preservation } from './fix.js';
export { verifyPack, validatePack, hashPack, canonical, packInfo, refreshPack, loadStored, type PackStorage, type RefreshResult } from './pack.js';
export { profileFindings, mergeProfiles, type Profile, type ProfileConstruction } from './profile.js';
export { marketingStyle, MARKETING_BANNED, type MarketingStyleOptions } from './styles.js';
export { DEFAULT_PACK };

export interface ChiselOptions extends VerifyOptions {
  /** Start from this pack instead of the one that ships with the package. */
  pack?: Rulepack;
  /** Where newer packs are published. Only this address is fetched, and only the pack, never your text. */
  refreshUrl?: string;
  storage?: PackStorage;
  fetch?: typeof fetch;
  /** How long before the next pack check. Default one day. */
  maxAgeMs?: number;
  staleAfterDays?: number;
}

/** A linter that keeps its rulepack fresh. `lint` is synchronous and always uses the newest verified pack it has. */
export function createChisel(opts: ChiselOptions = {}) {
  let pack = opts.pack ?? DEFAULT_PACK;
  let last: RefreshResult | null = null;
  let pending: Promise<RefreshResult> | null = null;
  const ready = loadStored(pack, opts.storage, opts).then((p) => { pack = p; });

  async function refresh(force = false): Promise<RefreshResult> {
    await ready;
    if (!opts.refreshUrl) return { pack, updated: false, checked: false, error: 'No refresh address was set.' };
    pending ??= refreshPack({ ...opts, url: opts.refreshUrl, current: pack, force }).then((r) => { if (r.updated) pack = r.pack; last = r; return r; }).finally(() => { pending = null; });
    return pending;
  }
  // Check for a newer pack in the background when the one in use is more than a day old. Failures never reach the caller.
  if (opts.refreshUrl) void refresh().catch(() => {});

  return {
    get pack() { return pack; },
    get lastRefresh() { return last; },
    refresh,
    ready,
    lint(text: string, o: LintOptions = {}): Report {
      const report = lintText(text, { staleAfterDays: opts.staleAfterDays, ...o, pack: o.pack ?? pack });
      if (opts.refreshUrl && report.pack.ageDays >= 1) void refresh().catch(() => {});
      if (last?.error) report.warnings.push(`The last rulepack check failed: ${last.error}`);
      return report;
    },
  };
}
