import { DEFAULT_PACK } from './defaultpack.js';
import { applyFixes as fixText } from './fix.js';
import type { History, HistoryBatch } from './history.js';
import { lint as lintText, type LintOptions } from './rules.js';
import { loadStored, refreshPack, type PackStorage, type RefreshResult, type VerifyOptions } from './pack.js';
import type { Report, Rulepack } from './types.js';

export * from './types.js';
export { lint, countWords, DEFAULT_INCLUDE, type LintOptions } from './rules.js';
export { judge, judgePrompt, locate, JUDGE_SIGNS, type Model, type JudgeResult, type JudgeFlag, type JudgeRequest } from './judge.js';
export { applyFixes, rewrite, factsPreserved, factsOf, type RewriteResult, type AppliedFix, type Preservation } from './fix.js';
export { findEmDashes, removeEmDashes, type DashEdit, type DashOptions } from './dashes.js';
export { verifyPack, validatePack, hashPack, canonical, packInfo, refreshPack, loadStored, type PackStorage, type RefreshResult } from './pack.js';
export { profileFindings, mergeProfiles, type Profile, type ProfileConstruction } from './profile.js';
export { marketingStyle, MARKETING_BANNED, NO_LONG_DASHES, americanReaders, punctuationCheck, type MarketingStyleOptions, type AmericanReadersOptions } from './styles.js';
export { createDismissals, dismissalFor, type Dismissal, type DismissalStorage } from './dismiss.js';
export { createHistory, historyTotals, historyCsv, type History, type HistoryBatch, type HistoryRow, type HistoryTotal, type Correction, type Outcome } from './history.js';
export { learnFrom, parseOwn, usedBefore, MIN_OWN_WORDS, type OwnWriting, type OwnWritingResult } from './own.js';
export { DEFAULT_PACK };

export interface ChiselOptions extends VerifyOptions {
  /** Start from this pack instead of the one that ships with the package. */
  pack?: Rulepack;
  /** Where newer packs are published. Default OFFICIAL_PACK_URL. `false` turns updating off.
   *  Only this address is fetched, and only the pack, never your text. */
  refreshUrl?: string | false;
  storage?: PackStorage;
  fetch?: typeof fetch;
  /** How long before the next pack check. Default one day. */
  maxAgeMs?: number;
  staleAfterDays?: number;
  /** Count the corrections `applyFixes` makes, in a history from `createHistory`. Off unless you pass one. It holds counts, never text, and is
   *  never sent anywhere by Chisel. */
  history?: History;
}

/** Where the current rules are published. The weekly update of the rules shows up here without a new release. */
export const OFFICIAL_PACK_URL = 'https://chisel.extrafemi.com/pack.json';

/** Without storage of your own, the time of the last check and the pack are kept for as long as the program runs. */
function memory(): PackStorage {
  let saved: { pack?: Rulepack; checkedAt: number } | null = null;
  return { get: async () => saved, set: async (v) => { saved = v; } };
}

/** A linter that keeps its rulepack fresh. `lint` is synchronous and always uses the newest verified pack it has. */
export function createChisel(opts: ChiselOptions = {}) {
  let pack = opts.pack ?? DEFAULT_PACK;
  let last: RefreshResult | null = null;
  let pending: Promise<RefreshResult> | null = null;
  const url = opts.refreshUrl === false ? null : (opts.refreshUrl ?? OFFICIAL_PACK_URL);
  const storage = opts.storage ?? memory();
  const ready = loadStored(pack, storage, opts).then((p) => { pack = p; });

  async function refresh(force = false): Promise<RefreshResult> {
    await ready;
    if (!url) return { pack, updated: false, checked: false, error: 'Updating is turned off.' };
    pending ??= refreshPack({ ...opts, url, storage, current: pack, force }).then((r) => { if (r.updated) pack = r.pack; if (r.checked || r.error) last = r; return r; }).finally(() => { pending = null; });
    return pending;
  }
  // Check for a newer pack in the background. Failures never reach the caller.
  const quietly = () => { if (url) void refresh().catch(() => {}); };
  quietly();

  return {
    get pack() { return pack; },
    get lastRefresh() { return last; },
    refresh,
    ready,
    lint(text: string, o: LintOptions = {}): Report {
      const report = lintText(text, { staleAfterDays: opts.staleAfterDays, ...o, pack: o.pack ?? pack });
      if (report.pack.ageDays >= 1) quietly();
      if (last?.error && report.pack.stale) report.warnings.push(`The last rulepack check failed: ${last.error}`);
      return report;
    },
    /** The mechanical fixes, using the same pack as `lint`. With a history, `batch` is there to say what became of them. */
    applyFixes(text: string, report: Pick<Report, 'findings' | 'variety'>): ReturnType<typeof fixText> & { batch?: HistoryBatch } {
      const result = fixText(text, report, pack);
      return opts.history ? { ...result, batch: opts.history.record(result.applied, result.text, { variety: report.variety?.id }) } : result;
    },
  };
}
