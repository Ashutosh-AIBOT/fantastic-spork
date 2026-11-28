import { existsSync, mkdirSync, readFileSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../../storage/atomic-write'
import type { CheckReport, RepoName } from './types'

interface Rec { sha: string; at: number }
type Record_ = Partial<Record<RepoName, { current: Rec; previous?: Rec }>>
export interface PromoteDeps { liveDir: string; recordFile: string; now?: () => number }
export interface PromoteArgs { name: RepoName; dir: string; sha: string; report: CheckReport; approvalId?: string; confirmLicense?: boolean }
const read = (f: string): Record_ => { try { return JSON.parse(readFileSync(f, 'utf8')) as Record_ } catch { return {} } }
const live = (d: PromoteDeps, name: string, sha: string): string => join(d.liveDir, `${name}-${sha.slice(0, 12)}`)

/** Makes a checked version the live one. Refused unless every check passed, the owner's approval id is present, and (when the licence changed) the owner confirmed it. The previous version stays on disk for rollback. */
export function promote(a: PromoteArgs, d: PromoteDeps): { ok: true } | { ok: false; error: string } {
  if (!a.report.ok) return { ok: false, error: 'A check failed, so the version in use stays.' }
  if (!a.approvalId) return { ok: false, error: 'Needs your approval first.' }
  if (a.report.licenseChanged && !a.confirmLicense) return { ok: false, error: 'The licence changed: confirm that you read it.' }
  mkdirSync(d.liveDir, { recursive: true }); const rec = read(d.recordFile); const cur = rec[a.name]?.current
  if (cur?.sha === a.sha) return { ok: true }
  const dest = live(d, a.name, a.sha); rmSync(dest, { recursive: true, force: true }); renameSync(a.dir, dest)
  if (rec[a.name]?.previous && rec[a.name]!.previous!.sha !== cur?.sha) rmSync(live(d, a.name, rec[a.name]!.previous!.sha), { recursive: true, force: true })
  rec[a.name] = { current: { sha: a.sha, at: (d.now ?? Date.now)() }, ...(cur ? { previous: cur } : {}) }
  atomicWriteFileSync(d.recordFile, JSON.stringify(rec, null, 2)); return { ok: true }
}
/** Puts the previous recorded version back in use, in one call. */
export function rollback(name: RepoName, d: PromoteDeps): { ok: true; sha: string } | { ok: false; error: string } {
  const rec = read(d.recordFile); const e = rec[name]; if (!e?.previous) return { ok: false, error: 'There is no earlier version to go back to.' }
  if (!existsSync(live(d, name, e.previous.sha))) return { ok: false, error: 'The earlier version is no longer on disk.' }
  rec[name] = { current: e.previous, previous: e.current }; atomicWriteFileSync(d.recordFile, JSON.stringify(rec, null, 2)); return { ok: true, sha: e.previous.sha }
}
/** The version in use (its folder and sha), or null. */
export function current(name: RepoName, d: PromoteDeps): { dir: string; sha: string } | null { const c = read(d.recordFile)[name]?.current; return c ? { dir: live(d, name, c.sha), sha: c.sha } : null }
