import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { atomicWriteFileSync } from '../../src/main/storage/atomic-write'
import { forbiddenReason, isWithin, realPath } from './paths'
import { ProtectedRegistry } from './protected-registry'

/**
 * The only code in the laptop and scanner modules that deletes anything (an architecture test enforces it).
 *
 * - `trash`: user data (e.g. a fully backed-up repo) is moved into the Cosmic trash and can be restored for 7 days.
 * - `regenerable`: caches that rebuild themselves are deleted for good, after the same checks.
 * - `removeOwned`: the app's own temp/quarantine folders, only inside the root that owns them.
 * Every path is checked first: never protected, never a system folder, never home or a top-level folder of home.
 */

export interface TrashEntry {
  id: string
  originalPath: string
  trashedAt: string
  reason: string
  by: string
}

export interface DeleteOutcome {
  trashed: TrashEntry[]
  deleted: string[]
  refused: Array<{ path: string; why: string }>
}

const DAY = 24 * 60 * 60 * 1000
export const TRASH_DAYS = 7

export class SafeDelete {
  readonly registry: ProtectedRegistry
  private readonly trashDir: string
  private readonly indexFile: string

  constructor(private readonly home = homedir(), readonly stateDir = join(home, '.cosmic-security'), private readonly now: () => number = Date.now, private readonly newId: () => string = randomUUID) {
    this.registry = new ProtectedRegistry(home, stateDir, () => new Date(this.now()).toISOString())
    this.trashDir = join(stateDir, 'trash')
    this.indexFile = join(this.trashDir, 'index.json')
  }

  /** Why `path` must not be deleted, or null when it may be. */
  check(path: string): string | null {
    if (!existsSync(path)) return 'it does not exist'
    const forbidden = forbiddenReason(path, this.home)
    if (forbidden) return `it is ${forbidden}`
    const blocker = this.registry.blocking(path)
    if (blocker) return `it is protected (${blocker.path}: ${blocker.reason})`
    return null
  }

  delete(paths: readonly string[], opts: { mode: 'trash' | 'regenerable'; reason: string; by: string }): DeleteOutcome {
    const out: DeleteOutcome = { trashed: [], deleted: [], refused: [] }
    for (const raw of paths) {
      const why = this.check(raw)
      if (why) { out.refused.push({ path: raw, why }); continue }
      const real = realPath(raw)
      try {
        if (opts.mode === 'regenerable') { rmSync(real, { recursive: true, force: true }); out.deleted.push(real); continue }
        out.trashed.push(this.moveToTrash(real, opts.reason, opts.by))
      } catch (e) {
        const code = (e as NodeJS.ErrnoException).code
        out.refused.push({ path: raw, why: code === 'EXDEV' ? 'it is on another disk than the Cosmic trash (nothing was deleted)' : String((e as Error).message) })
      }
    }
    return out
  }

  /** Removes the app's own temp or quarantine folder; refuses anything outside `ownerRoot`. */
  removeOwned(path: string, ownerRoot: string): void {
    const real = realPath(path)
    const root = realPath(ownerRoot)
    if (real === root || !isWithin(real, root)) throw new Error(`refusing to remove ${path}: it is not inside ${ownerRoot}`)
    if (this.registry.blocking(real)) throw new Error(`refusing to remove ${path}: it is protected`)
    rmSync(real, { recursive: true, force: true })
  }

  listTrash(): Array<TrashEntry & { purgeAfter: string }> {
    return this.readIndex().map((e) => ({ ...e, purgeAfter: new Date(Date.parse(e.trashedAt) + TRASH_DAYS * DAY).toISOString() }))
  }

  restore(id: string): TrashEntry {
    const entries = this.readIndex()
    const entry = entries.find((e) => e.id === id)
    if (!entry) throw new Error('No such item in the trash.')
    if (existsSync(entry.originalPath)) throw new Error(`Something already exists at ${entry.originalPath}; move it away first.`)
    mkdirSync(dirname(entry.originalPath), { recursive: true })
    renameSync(this.itemPath(id), entry.originalPath)
    this.writeIndex(entries.filter((e) => e.id !== id))
    return entry
  }

  /** Deletes trash items for good: the given ids, or (without ids) everything older than 7 days. */
  purge(ids?: readonly string[]): TrashEntry[] {
    const cutoff = this.now() - TRASH_DAYS * DAY
    const entries = this.readIndex()
    const gone = entries.filter((e) => (ids ? ids.includes(e.id) : Date.parse(e.trashedAt) <= cutoff))
    for (const e of gone) rmSync(join(this.trashDir, e.id), { recursive: true, force: true })
    this.writeIndex(entries.filter((e) => !gone.includes(e)))
    return gone
  }

  private moveToTrash(real: string, reason: string, by: string): TrashEntry {
    const entry: TrashEntry = { id: this.newId(), originalPath: real, trashedAt: new Date(this.now()).toISOString(), reason: reason.slice(0, 300), by: by.slice(0, 60) }
    mkdirSync(join(this.trashDir, entry.id), { recursive: true, mode: 0o700 })
    renameSync(real, this.itemPath(entry.id))
    this.writeIndex([...this.readIndex(), entry])
    return entry
  }

  private itemPath(id: string): string { return join(this.trashDir, id, 'item') }

  private readIndex(): TrashEntry[] {
    if (!existsSync(this.indexFile)) return []
    try { const raw = JSON.parse(readFileSync(this.indexFile, 'utf8')) as unknown; return Array.isArray(raw) ? (raw as TrashEntry[]) : [] } catch { return [] }
  }

  private writeIndex(entries: TrashEntry[]): void {
    atomicWriteFileSync(this.indexFile, JSON.stringify(entries, null, 2), { mode: 0o600 })
  }
}

let shared: SafeDelete | null = null
/** The app's one SafeDelete over the real home folder. */
export function safeDeleter(): SafeDelete {
  shared ??= new SafeDelete()
  return shared
}
