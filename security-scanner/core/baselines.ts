import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { atomicWriteFileSync } from '../../src/main/storage/atomic-write'
import { makeFinding, type Finding } from '../findings'

export type BaselineCategory = 'persistence' | 'network' | 'agents' | 'binaries'

export interface BaselineEntry {
  key: string
  category: BaselineCategory
  hash: string
  detail?: string
  approvedAt: string | null
}

export interface BaselineSnapshot {
  version: number
  createdAt: string
  entries: Record<string, BaselineEntry>
}

export interface DriftItem {
  kind: 'added' | 'removed' | 'changed'
  key: string
  category: BaselineCategory
  previousHash?: string
  currentHash?: string
  detail?: string
}

export function sha256Text(text: string | Buffer): string {
  return createHash('sha256').update(text).digest('hex')
}

export function diffBaselineEntries(
  previous: Readonly<Record<string, BaselineEntry>>,
  current: Readonly<Record<string, Omit<BaselineEntry, 'approvedAt'>>>
): DriftItem[] {
  const drift: DriftItem[] = []
  for (const key in current) {
    const cur = current[key]!
    const prev = previous[key]
    if (!prev) {
      drift.push({ kind: 'added', key, category: cur.category, currentHash: cur.hash, detail: cur.detail })
    } else if (prev.hash !== cur.hash) {
      drift.push({ kind: 'changed', key, category: cur.category, previousHash: prev.hash, currentHash: cur.hash, detail: cur.detail })
    }
  }
  for (const key in previous) {
    if (!(key in current)) {
      const prev = previous[key]!
      drift.push({ kind: 'removed', key, category: prev.category, previousHash: prev.hash, detail: prev.detail })
    }
  }
  return drift
}

const DRIFT_CATEGORY_ID: Record<BaselineCategory, string> = {
  persistence: 'persistence-autoruns',
  network: 'network-c2-exfil',
  agents: 'ai-agent-threats',
  binaries: 'rootkits-kernel'
}

export function driftToFindings(drift: readonly DriftItem[]): Finding[] {
  return drift.map((d) =>
    makeFinding({
      tool: 'baseline-drift',
      ruleId: `drift-${d.category}-${d.kind}`,
      title: `${d.category} ${d.kind}: ${d.key}`,
      severity: 'check',
      category: DRIFT_CATEGORY_ID[d.category],
      kind: d.category === 'network' ? 'socket' : d.category === 'persistence' ? 'unit' : d.category === 'agents' ? 'config' : 'file',
      ref: d.key,
      evidence: d.detail ?? `${d.category} entry ${d.kind} (approve as new normal if expected)`
    })
  )
}

export class BaselineStore {
  constructor(private readonly filePath: string) {}

  load(): BaselineSnapshot | null {
    if (!existsSync(this.filePath)) return null
    try {
      const parsed = JSON.parse(readFileSync(this.filePath, 'utf8')) as Partial<BaselineSnapshot>
      if (!parsed || typeof parsed.entries !== 'object' || !parsed.entries) return null
      return {
        version: typeof parsed.version === 'number' ? parsed.version : 1,
        createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
        entries: parsed.entries as Record<string, BaselineEntry>
      }
    } catch {
      return null
    }
  }

  save(snapshot: BaselineSnapshot): void {
    mkdirSync(dirname(this.filePath), { recursive: true, mode: 0o700 })
    atomicWriteFileSync(this.filePath, JSON.stringify(snapshot, null, 2), { mode: 0o600 })
  }

  /**
   * Evaluates `current` against the saved baseline.
   * On first run, saves all entries as `unreviewed` (`approvedAt: null`) and returns `firstRun: true`.
   */
  evaluate(
    current: Readonly<Record<string, Omit<BaselineEntry, 'approvedAt'>>>,
    nowIso = new Date().toISOString()
  ): { firstRun: boolean; drift: DriftItem[]; findings: Finding[]; unreviewedCount: number } {
    const existing = this.load()
    if (!existing) {
      const entries: Record<string, BaselineEntry> = {}
      for (const [k, v] of Object.entries(current)) {
        entries[k] = { ...v, approvedAt: null }
      }
      this.save({ version: 1, createdAt: nowIso, entries })
      return { firstRun: true, drift: [], findings: [], unreviewedCount: Object.keys(entries).length }
    }
    const drift = diffBaselineEntries(existing.entries, current)
    const unreviewedCount = Object.values(existing.entries).filter((e) => !e.approvedAt).length
    return { firstRun: false, drift, findings: driftToFindings(drift), unreviewedCount }
  }

  /** T1 action: marks a drift item or unreviewed entry as approved normal. */
  approve(entry: Omit<BaselineEntry, 'approvedAt'>, nowIso = new Date().toISOString()): BaselineSnapshot {
    const existing = this.load() ?? { version: 1, createdAt: nowIso, entries: {} }
    const next: BaselineSnapshot = {
      version: existing.version + 1,
      createdAt: existing.createdAt,
      entries: {
        ...existing.entries,
        [entry.key]: { ...entry, approvedAt: nowIso }
      }
    }
    this.save(next)
    return next
  }

  removeApproved(key: string, nowIso = new Date().toISOString()): BaselineSnapshot | null {
    const existing = this.load()
    if (!existing) return null
    const entries = { ...existing.entries }
    delete entries[key]
    const next: BaselineSnapshot = { version: existing.version + 1, createdAt: nowIso, entries }
    this.save(next)
    return next
  }
}

function hashDirFiles(
  dir: string,
  category: BaselineCategory,
  out: Record<string, Omit<BaselineEntry, 'approvedAt'>>
): void {
  if (!existsSync(dir)) return
  try {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name)
      try {
        const st = statSync(full)
        if (!st.isFile() || st.size > 4 * 1024 * 1024) continue
        out[full] = { key: full, category, hash: sha256Text(readFileSync(full)) }
      } catch { /* skip unreadable */ }
    }
  } catch { /* skip unreadable dir */ }
}

/** Collects persistence, agent config, and binary baseline entries from standard user paths. */
export function collectDefaultBaselineEntries(homeDir = homedir()): Record<string, Omit<BaselineEntry, 'approvedAt'>> {
  const out: Record<string, Omit<BaselineEntry, 'approvedAt'>> = {}
  hashDirFiles(join(homeDir, '.config', 'systemd', 'user'), 'persistence', out)
  hashDirFiles(join(homeDir, '.config', 'autostart'), 'persistence', out)
  hashDirFiles(join(homeDir, '.local', 'bin'), 'binaries', out)
  for (const rc of ['.bashrc', '.zshrc', '.profile']) {
    const p = join(homeDir, rc)
    if (existsSync(p)) {
      try { out[p] = { key: p, category: 'persistence', hash: sha256Text(readFileSync(p)) } } catch { /* ignore */ }
    }
  }
  for (const mcp of [join(homeDir, '.claude.json'), join(homeDir, '.cursor', 'mcp.json'), join(homeDir, '.openclaw', 'config.json')]) {
    if (existsSync(mcp)) {
      try { out[mcp] = { key: mcp, category: 'agents', hash: sha256Text(readFileSync(mcp)) } } catch { /* ignore */ }
    }
  }
  return out
}
