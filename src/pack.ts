/* Packs: the rules are data, so they can be updated without a new release of the code.
   A pack is checked before it is used: its shape, its hash, and an optional signature you verify yourself. A pack that fails is never applied,
   and the pack that came with the package keeps working. Only the pack is fetched. The text you lint never leaves your machine. */
import type { PackInfo, Rulepack, RuleStatus, Severity } from './types.js';

const STATUSES: RuleStatus[] = ['rising', 'active', 'fading', 'retired', 'candidate'];
const SEVERITIES: Severity[] = ['unambiguous', 'strong', 'weak'];
export const MAX_PACK_BYTES = 2_000_000;
export const DEFAULT_STALE_DAYS = 45;
const DAY = 86_400_000;

/** Keys sorted, no whitespace, the `hash` and `signature` fields left out. The same bytes on every platform. */
export function canonical(value: unknown): string {
  const skip = (k: string, top: boolean) => top && (k === 'hash' || k === 'signature');
  const go = (v: unknown, top: boolean): string => Array.isArray(v)
    ? `[${v.map((x) => go(x, false)).join(',')}]`
    : v && typeof v === 'object'
      ? `{${Object.keys(v as object).filter((k) => !skip(k, top)).sort().map((k) => `${JSON.stringify(k)}:${go((v as Record<string, unknown>)[k], false)}`).join(',')}}`
      : JSON.stringify(v);
  return go(value, true);
}

export async function hashPack(pack: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(canonical(pack));
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return 'sha256:' + [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// A cheap guard against patterns that can run for a very long time on crafted text: a group with a repeat inside, repeated again.
const NESTED_REPEAT = /\((?:[^()\\]|\\.)*[+*](?:[^()\\]|\\.)*\)[+*{]/;

export function validatePack(input: unknown): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  const p = input as Partial<Rulepack> | null;
  if (!p || typeof p !== 'object') return { ok: false, errors: ['The pack is not an object.'] };
  if (p.schema !== 1) errors.push('The pack schema is not 1.');
  for (const k of ['name', 'version', 'generatedAt', 'attribution'] as const) if (typeof p[k] !== 'string' || !p[k]) errors.push(`The pack has no ${k}.`);
  if (typeof p.generatedAt === 'string' && Number.isNaN(Date.parse(p.generatedAt))) errors.push('generatedAt is not a date.');
  if (!Array.isArray(p.rules) || !p.rules.length) { errors.push('The pack has no rules.'); return { ok: false, errors }; }
  if (p.rules.length > 2000) errors.push('The pack has more than 2000 rules.');
  const ids = new Set<string>();
  for (const r of p.rules) {
    const id = String(r?.id ?? '');
    if (!id) { errors.push('A rule has no id.'); continue; }
    if (ids.has(id)) errors.push(`Rule ${id} appears twice.`);
    ids.add(id);
    if (!STATUSES.includes(r.status)) errors.push(`Rule ${id} has an unknown status.`);
    if (!SEVERITIES.includes(r.severity)) errors.push(`Rule ${id} has an unknown severity.`);
    if (r.kind !== 'words' && r.kind !== 'pattern') errors.push(`Rule ${id} has an unknown kind.`);
    if (!r.message || !r.source?.name || !r.source?.section) errors.push(`Rule ${id} needs a message and a source.`);
    if (!Array.isArray(r.match) || !r.match.length) { errors.push(`Rule ${id} has nothing to match.`); continue; }
    for (const m of r.match) {
      if (typeof m !== 'string' || m.length > 600) { errors.push(`Rule ${id} has a match that is not a short string.`); continue; }
      if (r.kind === 'pattern') {
        if (NESTED_REPEAT.test(m)) errors.push(`Rule ${id} has a pattern with a repeat inside a repeat, which can run for a very long time.`);
        try { new RegExp(m, 'giu'); } catch { errors.push(`Rule ${id} has a pattern that is not a valid expression.`); }
      }
    }
  }
  return { ok: errors.length === 0, errors };
}

export interface VerifyOptions {
  /** Refuse a pack that carries no hash. Default true. */
  requireHash?: boolean;
  /** Check `pack.signature` over `pack.hash` with a key you trust. Return true to accept. */
  verify?: (pack: Rulepack, hash: string) => boolean | Promise<boolean>;
}

export async function verifyPack(pack: unknown, opts: VerifyOptions = {}): Promise<{ ok: boolean; errors: string[]; hash?: string }> {
  const shape = validatePack(pack);
  if (!shape.ok) return shape;
  const p = pack as Rulepack;
  const hash = await hashPack(p);
  if (p.hash ? p.hash !== hash : opts.requireHash !== false) return { ok: false, errors: [p.hash ? 'The pack hash does not match its contents.' : 'The pack carries no hash.'], hash };
  if (opts.verify && !(await opts.verify(p, hash))) return { ok: false, errors: ['The pack signature was not accepted.'], hash };
  return { ok: true, errors: [], hash };
}

export function packInfo(pack: Rulepack, o: { now?: Date; staleAfterDays?: number } = {}): PackInfo {
  const now = (o.now ?? new Date()).getTime();
  const ageDays = Math.max(0, Math.floor((now - Date.parse(pack.generatedAt)) / DAY));
  return { name: pack.name, version: pack.version, generatedAt: pack.generatedAt, ageDays, stale: ageDays > (o.staleAfterDays ?? DEFAULT_STALE_DAYS), rules: pack.rules.length, hash: pack.hash };
}

export interface PackStorage { get(): Promise<{ pack?: Rulepack; checkedAt?: number } | null | undefined>; set(v: { pack?: Rulepack; checkedAt: number }): Promise<void> }

export interface RefreshOptions extends VerifyOptions {
  url: string;
  /** The pack in use now. A fetched pack is applied only if it is newer. */
  current: Rulepack;
  storage?: PackStorage;
  fetch?: typeof fetch;
  /** Do not fetch again within this many milliseconds of the last check. Default one day. */
  maxAgeMs?: number;
  timeoutMs?: number;
  now?: () => number;
  /** Fetch even when the last check was recent. */
  force?: boolean;
}
export interface RefreshResult { pack: Rulepack; updated: boolean; checked: boolean; error?: string }

function allowedUrl(raw: string): boolean {
  try { const u = new URL(raw); return u.protocol === 'https:' || (u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1')); } catch { return false; }
}

/** Reads the pack saved by an earlier refresh, if it is valid and newer than `current`. */
export async function loadStored(current: Rulepack, storage: PackStorage | undefined, o: VerifyOptions = {}): Promise<Rulepack> {
  const saved = await storage?.get().catch(() => null);
  if (saved?.pack && Date.parse(saved.pack.generatedAt) > Date.parse(current.generatedAt) && (await verifyPack(saved.pack, o)).ok) return saved.pack;
  return current;
}

export async function refreshPack(opts: RefreshOptions): Promise<RefreshResult> {
  const now = opts.now ?? Date.now;
  const f = opts.fetch ?? globalThis.fetch;
  const saved = await opts.storage?.get().catch(() => null);
  const current = opts.current;
  if (!opts.force && saved?.checkedAt && now() - saved.checkedAt < (opts.maxAgeMs ?? DAY)) return { pack: current, updated: false, checked: false };
  if (!allowedUrl(opts.url)) return { pack: current, updated: false, checked: false, error: 'The pack address must be https.' };
  const done = async (r: RefreshResult) => { await opts.storage?.set({ pack: r.updated ? r.pack : saved?.pack, checkedAt: now() }).catch(() => {}); return r; };
  try {
    const res = await f(opts.url, { redirect: 'follow', signal: AbortSignal.timeout(opts.timeoutMs ?? 8000), headers: { accept: 'application/json' } });
    if (!res.ok) return done({ pack: current, updated: false, checked: true, error: `The pack server answered ${res.status}.` });
    const body = await res.text();
    if (body.length > MAX_PACK_BYTES) return done({ pack: current, updated: false, checked: true, error: 'The pack is larger than allowed.' });
    const next = JSON.parse(body);
    const v = await verifyPack(next, opts);
    if (!v.ok) return done({ pack: current, updated: false, checked: true, error: v.errors.join(' ') });
    if (!(Date.parse(next.generatedAt) > Date.parse(current.generatedAt))) return done({ pack: current, updated: false, checked: true });
    return done({ pack: next as Rulepack, updated: true, checked: true });
  } catch (e) {
    return done({ pack: current, updated: false, checked: true, error: e instanceof Error ? e.message : String(e) });
  }
}
