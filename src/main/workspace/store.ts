import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { MAX_ITEMS, cleanItem, metaOf, type WorkItem, type WorkItemMeta } from '../../shared/workspace'

const SAFE_ID = /^[a-z0-9][a-z0-9-]{0,80}$/

/** The Xomni Workspace on disk: one JSON file per item under `dir`. Only this class touches the files; ids are checked, so no item can name a path. */
export class WorkspaceStore {
  constructor(private readonly dir: string, private readonly now: () => number = Date.now) {}
  private file = (id: string): string => join(this.dir, `${id}.json`)

  get(id: string): WorkItem | null {
    if (!SAFE_ID.test(id) || !existsSync(this.file(id))) return null
    try { return JSON.parse(readFileSync(this.file(id), 'utf8')) as WorkItem } catch { return null }
  }
  list(): WorkItemMeta[] {
    let names: string[] = []
    try { names = readdirSync(this.dir).filter((n) => n.endsWith('.json')) } catch { return [] }
    return names.map((n) => this.get(n.slice(0, -5))).filter((i): i is WorkItem => i !== null).map(metaOf).sort((a, b) => b.updatedAt - a.updatedAt)
  }
  /** Creates (no id, or an id that does not exist) or updates (the id of an existing item) from untrusted input. */
  save(raw: unknown, by: string): { ok: true; item: WorkItem; created: boolean } | { ok: false; error: string } {
    const id = typeof (raw as { id?: unknown })?.id === 'string' ? String((raw as { id: string }).id) : ''
    const prev = id ? this.get(id) : null
    if (!prev && this.list().length >= MAX_ITEMS) return { ok: false, error: `The workspace is full (${MAX_ITEMS} items). Delete one first.` }
    const r = cleanItem(raw, prev, this.now(), by)
    if (!r.ok) return r
    if (!SAFE_ID.test(r.item.id)) return { ok: false, error: 'Bad id: use lowercase letters, digits and dashes.' }
    mkdirSync(this.dir, { recursive: true, mode: 0o700 })
    atomicWriteFileSync(this.file(r.item.id), JSON.stringify(r.item), { mode: 0o600 })
    return { ok: true, item: r.item, created: !prev }
  }
  remove(id: string): boolean { if (!SAFE_ID.test(id) || !existsSync(this.file(id))) return false; unlinkSync(this.file(id)); return true }
}
