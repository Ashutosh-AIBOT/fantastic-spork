import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../../src/main/storage/atomic-write'
import type { Finding } from './schema'

/**
 * "This is a false alarm, because …". An entry names one finding (or a rule on a target), carries the reason and
 * who decided, and — for files — the file's SHA-256 at that moment: when the file changes, the alarm comes back.
 */
export interface AllowEntry {
  findingId?: string
  ruleId?: string
  /** Exact target ref, or a prefix ending in `*`. */
  target?: string
  reason: string
  /** SHA-256 of the file when it was judged safe (files only). */
  sha256?: string
  addedBy: string
  addedAt: string
  expiresAt?: string
}

export const sha256File = (path: string): string | null => {
  try { return createHash('sha256').update(readFileSync(path)).digest('hex') } catch { return null }
}

const targetMatches = (pattern: string | undefined, ref: string): boolean =>
  pattern === undefined || (pattern.endsWith('*') ? ref.startsWith(pattern.slice(0, -1)) : pattern === ref)

/** The entry that excuses `f` right now, or null. Expired entries and changed files never excuse anything. */
export function excusedBy(f: Finding, entries: readonly AllowEntry[], now: Date, hashOf: (path: string) => string | null = sha256File): AllowEntry | null {
  for (const e of entries) {
    if (!e.reason.trim()) continue
    if (e.expiresAt && Date.parse(e.expiresAt) <= now.getTime()) continue
    // By finding id; otherwise by rule and/or target (an entry naming neither would excuse everything, so it never matches).
    const hits = e.findingId
      ? e.findingId === f.id
      : (e.ruleId !== undefined || e.target !== undefined) && (e.ruleId === undefined || e.ruleId === f.ruleId) && targetMatches(e.target, f.target.ref)
    if (!hits) continue
    if (e.sha256 && f.target.kind === 'file' && hashOf(f.target.ref) !== e.sha256) continue
    return e
  }
  return null
}

/** Marks excused findings `allowlisted` (with the reason); they stay visible, they just stop counting as open. */
export function applyAllowlist(findings: readonly Finding[], entries: readonly AllowEntry[], now = new Date(), hashOf?: (path: string) => string | null): Finding[] {
  return findings.map((f) => { const e = excusedBy(f, entries, now, hashOf); return e ? { ...f, status: 'allowlisted' as const, allowReason: e.reason } : f })
}

/** The allowlist file (~/.cosmic-security/allowlist.json). */
export class AllowlistStore {
  readonly file: string
  constructor(dir = join(homedir(), '.cosmic-security')) { this.file = join(dir, 'allowlist.json') }
  list(): AllowEntry[] {
    if (!existsSync(this.file)) return []
    try { const v = JSON.parse(readFileSync(this.file, 'utf8')) as unknown; return Array.isArray(v) ? (v as AllowEntry[]) : [] } catch { return [] }
  }
  /** Adds an entry for one finding; files are pinned to their current SHA-256. */
  allow(f: Finding, reason: string, addedBy: string, opts: { expiresAt?: string; now?: Date; hashOf?: (p: string) => string | null } = {}): AllowEntry {
    if (!reason.trim()) throw new Error('Say why this is safe: an allowlist entry needs a reason.')
    const sha = f.target.kind === 'file' ? (opts.hashOf ?? sha256File)(f.target.ref) : null
    const entry: AllowEntry = { findingId: f.id, reason: reason.trim().slice(0, 500), addedBy, addedAt: (opts.now ?? new Date()).toISOString(), ...(sha ? { sha256: sha } : {}), ...(opts.expiresAt ? { expiresAt: opts.expiresAt } : {}) }
    atomicWriteFileSync(this.file, JSON.stringify([...this.list().filter((e) => e.findingId !== f.id), entry], null, 2), { mode: 0o600 })
    return entry
  }
  remove(findingId: string): boolean {
    const before = this.list()
    const after = before.filter((e) => e.findingId !== findingId)
    if (after.length !== before.length) atomicWriteFileSync(this.file, JSON.stringify(after, null, 2), { mode: 0o600 })
    return after.length !== before.length
  }
}
