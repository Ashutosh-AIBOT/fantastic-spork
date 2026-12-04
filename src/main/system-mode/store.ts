import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import {
  localDateIso,
  nextJitteredRunIso,
  type CardProgressSnapshot,
  type SystemModeState
} from '../../shared/system-mode'
import { atomicWriteFileSync } from '../storage/atomic-write'

export interface StoredPersonSystemMode extends SystemModeState {
  snapshotsByCard: Record<string, CardProgressSnapshot>
  midnightPlannedDate?: string
}

const emptyState = (now = new Date()): StoredPersonSystemMode => ({
  active: true,
  startedAt: now.toISOString(),
  lastSeenAt: null,
  resumeGapMinutes: 0,
  todayDate: localDateIso(now),
  earthScan: { status: 'idle', lastScannedAt: null, summary: 'Pending Earthly Identity scan', routedToWorkspace: false },
  queue: [],
  lastAnalysisAt: null,
  nextAnalysisAt: nextJitteredRunIso(now, 120, 150),
  cardLastAnalyzed: {},
  snapshotsByCard: {},
  deltasByDate: {}
})

/** Crash-safe persistence for System Mode state, per-card timestamps, and 2h-2h30m delta logs. */
export class SystemModeStore {
  private cache: Record<string, StoredPersonSystemMode> | null = null
  constructor(
    private readonly filePath: string,
    private readonly onWarn?: (msg: string) => void
  ) {}

  private loadAll(): Record<string, StoredPersonSystemMode> {
    if (this.cache) return this.cache
    try {
      this.cache = existsSync(this.filePath) ? (JSON.parse(readFileSync(this.filePath, 'utf8')) as Record<string, StoredPersonSystemMode>) : {}
    } catch (e) {
      this.onWarn?.(`system-mode store read failed: ${e instanceof Error ? e.message : String(e)}`)
      this.cache = {}
    }
    return this.cache
  }

  private writeAll(all: Record<string, StoredPersonSystemMode>): void {
    mkdirSync(dirname(this.filePath), { recursive: true, mode: 0o700 })
    atomicWriteFileSync(this.filePath, JSON.stringify(all, null, 2), { mode: 0o600 })
    this.cache = all
  }

  /** Returns the stored System Mode state for `personId`, creating defaults when absent. */
  get(personId: string, now = new Date()): StoredPersonSystemMode {
    const all = this.loadAll()
    return all[personId] ?? emptyState(now)
  }

  /** Persists the updated System Mode state for `personId`. */
  save(personId: string, state: StoredPersonSystemMode): StoredPersonSystemMode {
    const all = this.loadAll()
    this.writeAll({ ...all, [personId]: state })
    return state
  }

  /** Strips internal snapshot maps before sending System Mode state over IPC. */
  toPublicState(state: StoredPersonSystemMode): SystemModeState {
    const { snapshotsByCard: _snap, ...publicView } = state
    return publicView
  }

  /** Stamps `lastSeenAt` across all stored profiles (used on periodic ticks and app shutdown). */
  touchSeenAll(nowIso = new Date().toISOString()): void {
    const all = this.loadAll()
    const next: Record<string, StoredPersonSystemMode> = {}
    for (const [personKey, entry] of Object.entries(all)) next[personKey] = { ...entry, lastSeenAt: nowIso }
    if (Object.keys(next).length > 0) this.writeAll(next)
  }
}
