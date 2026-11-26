import { createHash } from 'node:crypto'
import type { MalwareFinding, MalwareFindingLevel } from '../../src/shared/laptop'
import { maskSecrets } from '../../src/shared/secrets'
import { MALWARE_TAXONOMY } from '../core/taxonomy'

export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info' | 'check'
export type TargetKind = 'file' | 'process' | 'socket' | 'repo' | 'branch' | 'unit' | 'package' | 'config' | 'firmware' | 'system'

/** One problem found, in the same shape whichever tool found it. */
export interface Finding {
  /** Stable across runs: the same problem on the same target keeps its id. */
  id: string
  tool: string
  /** Every tool that reported it (after merging duplicates); more engines = more confidence. */
  engines: string[]
  ruleId: string
  title: string
  category: string
  severity: Severity
  target: { kind: TargetKind; ref: string }
  /** At most 2 KB, credentials masked. */
  evidence: string
  status: 'open' | 'allowlisted'
  /** Why it was allowlisted, when it was. */
  allowReason?: string
}

/** What an adapter returns: findings, plus an error when the tool output could not be read (never a crash). */
export interface AdapterResult { findings: Finding[]; error?: string }

const RANK: Record<Severity, number> = { critical: 5, high: 4, medium: 3, check: 2, low: 1, info: 0 }
export const worse = (a: Severity, b: Severity): Severity => (RANK[a] >= RANK[b] ? a : b)
export const severityRank = (s: Severity): number => RANK[s]

/** Two reports are the same problem when they hit the same file, or the same rule on the same non-file target. */
export const mergeKey = (f: Pick<Finding, 'target' | 'ruleId'>): string =>
  f.target.kind === 'file' ? `file:${f.target.ref}` : `${f.target.kind}:${f.target.ref}:${f.ruleId}`

const hash = (s: string): string => createHash('sha256').update(s).digest('hex').slice(0, 24)

export function makeFinding(o: { tool: string; ruleId: string; title: string; category: string; severity: Severity; kind: TargetKind; ref: string; evidence?: string }): Finding {
  const target = { kind: o.kind, ref: o.ref }
  return {
    id: hash(mergeKey({ target, ruleId: o.ruleId })), tool: o.tool, engines: [o.tool], ruleId: o.ruleId, title: maskSecrets(o.title).slice(0, 300),
    category: o.category, severity: o.severity, target, evidence: maskSecrets(o.evidence ?? '').slice(0, 2048), status: 'open'
  }
}

const LEVEL: Record<Severity, MalwareFindingLevel> = { critical: 'CRITICAL', high: 'HIGH', medium: 'CHECK', check: 'CHECK', low: 'INFO', info: 'INFO' }
const titleOf = (id: string): string => MALWARE_TAXONOMY.find((c) => c.id === id)?.title ?? id

/** The older shape the scanner pages already show. */
export function toMalwareFinding(f: Finding): MalwareFinding {
  return {
    id: f.id, level: LEVEL[f.severity], categoryId: f.category, categoryTitle: titleOf(f.category), tool: f.engines.join(' + '),
    ...(f.target.kind === 'file' ? { path: f.target.ref } : {}), summary: f.engines.length > 1 ? `${f.title} (confirmed by ${f.engines.length} engines)` : f.title
  }
}
