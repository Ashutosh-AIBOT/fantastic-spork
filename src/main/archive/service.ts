import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { objectId, seal, open, type Backend, type VaultKeys } from '../data-vault'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { openPack, sealPack } from './pack'

export interface ArchiveCandidate { source: string; month: string; items: number }
export interface ArchivePack { id: string; source: string; month: string; kind: string; items: number; bytes: number; repo: string | null; uploadedAt: number | null; verifiedAt: number | null; removedLocalAt: number | null; createdAt: number }
interface ItemRecord { item: Record<string, unknown>; versions: unknown[]; observations: unknown[] }

export interface ArchiveDeps {
  db: DatabaseSync
  keys: () => VaultKeys
  /** The private GitHub repo on the data account; checked before every upload (refused when not private). */
  backend: () => Promise<Backend & { repo: string; isPrivate: () => Promise<boolean> }>
  stagingDir: string
  now?: () => number
  /** The person chose a public repo (data stays encrypted; only that the archive exists and its rough size are visible). */
  allowPublic?: () => boolean
}

const monthOf = (t: number): string => new Date(t).toISOString().slice(0, 7)
const monthRange = (m: string): [number, number] => { const [y, mo] = m.split('-').map(Number); return [Date.UTC(y!, mo! - 1, 1), Date.UTC(y!, mo!, 1)] }
const sha = (b: Buffer): string => createHash('sha256').update(b).digest('hex')
const MANIFEST = 'cosmic-archive-manifest-v1'

/**
 * The encrypted archive of old data (plan v4 §U). Items first seen before the cut-off are grouped per site per month,
 * sealed into packs (pack.ts) in the work folder's staging place, uploaded to the private yamiclaws repo, and
 * verified by downloading and opening them again. Only then — and only when you press Remove — are the local bodies
 * (text, versions, observations) removed; each item keeps its title, address, dates, importance and story, so search
 * still finds it as "archived · restore". Restore brings everything back with the original times.
 */
export class ArchiveService {
  private readonly now: () => number
  constructor(private readonly d: ArchiveDeps) { this.now = d.now ?? Date.now; mkdirSync(d.stagingDir, { recursive: true, mode: 0o700 }) }

  /** Months that could be archived: items first seen before `before`, not archived yet. */
  candidates(before: number): ArchiveCandidate[] {
    return this.d.db.prepare(`SELECT i.source_id AS source, strftime('%Y-%m', i.first_seen_at / 1000, 'unixepoch') AS month, COUNT(*) AS items FROM items i LEFT JOIN archived a ON a.item_id = i.id AND a.restored_at IS NULL WHERE i.first_seen_at < ? AND a.item_id IS NULL GROUP BY source, month ORDER BY month, source LIMIT 500`).all(before) as unknown as ArchiveCandidate[]
  }

  packs(): ArchivePack[] {
    return (this.d.db.prepare('SELECT * FROM archive_packs ORDER BY created_at DESC LIMIT 500').all() as Array<Record<string, unknown>>).map((r) => ({ id: String(r.id), source: String(r.source_id), month: String(r.month), kind: String(r.kind), items: Number(r.items), bytes: Number(r.bytes), repo: (r.repo as string | null) ?? null, uploadedAt: (r.uploaded_at as number | null) ?? null, verifiedAt: (r.verified_at as number | null) ?? null, removedLocalAt: (r.removed_local_at as number | null) ?? null, createdAt: Number(r.created_at) }))
  }

  private records(source: string, month: string): ItemRecord[] {
    const [from, to] = monthRange(month)
    const items = this.d.db.prepare(`SELECT i.* FROM items i LEFT JOIN archived a ON a.item_id = i.id AND a.restored_at IS NULL JOIN sources s ON s.id = i.source_id WHERE i.source_id = ? AND i.first_seen_at >= ? AND i.first_seen_at < ? AND a.item_id IS NULL AND s.privacy != 'secret' ORDER BY i.id`).all(source, from, to) as Array<Record<string, unknown>>
    return items.map((item) => ({ item, versions: this.d.db.prepare('SELECT * FROM item_versions WHERE item_id = ? ORDER BY v').all(Number(item.id)), observations: this.d.db.prepare('SELECT * FROM observations WHERE item_id = ? ORDER BY at').all(Number(item.id)) }))
  }

  private stagingFile(id: string): string { return join(this.d.stagingDir, `${id.replace(/[^\w.-]/g, '_')}.cap`) }
  private remoteId(id: string): string { return objectId(this.d.keys(), Buffer.from(`archive-pack:${id}`)) }

  /** Seals one site-month into packs (split when big) in the staging folder. Returns the new pack ids. */
  build(source: string, month: string): string[] {
    const recs = this.records(source, month)
    if (!recs.length) return []
    const keys = this.d.keys()
    const ids: string[] = []
    let part = 0; let start = 0
    while (start < recs.length) {
      let end = recs.length
      const pid = `${source}:${month}:${part}:${this.now()}`
      let out: ReturnType<typeof sealPack>
      for (;;) { // halve until the compressed pack fits the largest bucket
        try { out = sealPack(keys, pid, recs.slice(start, end)); break } catch (e) { if (end - start <= 1) throw e; end = start + Math.ceil((end - start) / 2) }
      }
      atomicWriteFileSync(this.stagingFile(pid), out.sealed, { mode: 0o600 })
      this.d.db.prepare('INSERT INTO archive_packs (id, source_id, month, kind, items, bytes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(pid, source, month, 'items', end - start, out.sealed.length, this.now())
      this.d.db.prepare(`INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v`).run(`pack-items:${pid}`, JSON.stringify(recs.slice(start, end).map((r) => Number(r.item.id))))
      ids.push(pid); part += 1; start = end
    }
    return ids
  }

  /** Uploads a staged pack, then downloads and opens it again; marks it verified only when the bytes come back identical. */
  async upload(id: string): Promise<ArchivePack> {
    const file = this.stagingFile(id)
    if (!existsSync(file)) throw new Error('This pack is not in the staging folder (already uploaded?).')
    const be = await this.d.backend()
    if (!(await be.isPrivate()) && !this.d.allowPublic?.()) throw new Error(`Refused: ${be.repo} is not a private repository. Turn on "allow a public repo" in Settings → Archive if you want that (the data stays encrypted).`)
    const sealed = readFileSync(file)
    const rid = this.remoteId(id)
    await be.putMany([{ id: rid, sealed }], `archive pack ${createHash('sha256').update(id).digest('hex').slice(0, 12)}`)
    this.d.db.prepare('UPDATE archive_packs SET repo = ?, uploaded_at = ? WHERE id = ?').run(be.repo, this.now(), id)
    const back = await be.get(rid)
    if (sha(back) !== sha(sealed)) throw new Error('Verify failed: the uploaded pack came back different. The local data is kept.')
    openPack(this.d.keys(), id, back) // must open with our key
    this.d.db.prepare('UPDATE archive_packs SET verified_at = ? WHERE id = ?').run(this.now(), id)
    await this.saveManifest(be)
    rmSync(file, { force: true })
    return this.packs().find((p) => p.id === id)!
  }

  /** The list of packs, itself sealed, so a new laptop with the recovery code can find everything. */
  private async saveManifest(be: Backend): Promise<void> {
    const list = this.packs().filter((p) => p.verifiedAt).map((p) => ({ id: p.id, source: p.source, month: p.month, items: p.items }))
    await be.putMany([{ id: objectId(this.d.keys(), Buffer.from(MANIFEST)), sealed: seal(this.d.keys(), Buffer.from(JSON.stringify(list))) }], 'archive manifest')
  }
  async remoteManifest(): Promise<Array<{ id: string; source: string; month: string; items: number }>> {
    const be = await this.d.backend()
    return JSON.parse(open(this.d.keys(), await be.get(objectId(this.d.keys(), Buffer.from(MANIFEST)))).toString('utf8')) as never
  }

  /** After a verified upload, and only on your click: removes the local text, versions and observations of that pack's items. */
  removeLocal(id: string): number {
    const p = this.packs().find((x) => x.id === id)
    if (!p?.verifiedAt) throw new Error('Only a pack that was uploaded and verified can be removed from this laptop.')
    if (p.removedLocalAt) return 0
    const ids = JSON.parse(String((this.d.db.prepare('SELECT v FROM meta WHERE k = ?').get(`pack-items:${id}`) as { v: string }).v)) as number[]
    const db = this.d.db
    db.exec('BEGIN')
    try {
      for (const itemId of ids) {
        db.prepare("INSERT INTO items_fts (items_fts, rowid, title, snippet) SELECT 'delete', id, title, snippet FROM items WHERE id = ?").run(itemId)
        db.prepare("UPDATE items SET snippet = '', state = 'archive' WHERE id = ?").run(itemId)
        db.prepare("INSERT INTO items_fts (rowid, title, snippet) SELECT id, title, '' FROM items WHERE id = ?").run(itemId)
        db.prepare('DELETE FROM item_versions WHERE item_id = ?').run(itemId)
        db.prepare('DELETE FROM observations WHERE item_id = ?').run(itemId)
        db.prepare('INSERT OR REPLACE INTO archived (item_id, pack_id, repo, archived_at, restored_at) VALUES (?, ?, ?, ?, NULL)').run(itemId, id, p.repo ?? '', this.now())
      }
      db.prepare('UPDATE archive_packs SET removed_local_at = ? WHERE id = ?').run(this.now(), id)
      db.exec('COMMIT')
    } catch (e) { db.exec('ROLLBACK'); throw e }
    return ids.length
  }

  /** Downloads, verifies and opens a pack, and puts its records back with their original times. */
  async restore(id: string): Promise<number> {
    if (!this.packs().find((p) => p.id === id)?.removedLocalAt) throw new Error('This pack is still on this laptop; nothing to restore.')
    const be = await this.d.backend()
    const recs = openPack(this.d.keys(), id, await be.get(this.remoteId(id))) as ItemRecord[]
    const db = this.d.db
    db.exec('BEGIN')
    try {
      for (const r of recs) {
        const it = r.item as { id: number; snippet: string; title: string; state: string }
        db.prepare("INSERT INTO items_fts (items_fts, rowid, title, snippet) SELECT 'delete', id, title, snippet FROM items WHERE id = ?").run(it.id)
        db.prepare("UPDATE items SET snippet = ?, state = CASE WHEN ? = 'archive' THEN 'keep' ELSE ? END WHERE id = ?").run(it.snippet, it.state, it.state, it.id)
        db.prepare('INSERT INTO items_fts (rowid, title, snippet) SELECT id, title, snippet FROM items WHERE id = ?').run(it.id)
        for (const v of r.versions as Array<Record<string, unknown>>) db.prepare('INSERT OR IGNORE INTO item_versions (item_id, v, fetched_at, content_hash, title, snippet) VALUES (?, ?, ?, ?, ?, ?)').run(Number(v.item_id), Number(v.v), Number(v.fetched_at), String(v.content_hash), String(v.title), String(v.snippet))
        for (const o of r.observations as Array<Record<string, unknown>>) db.prepare('INSERT INTO observations (item_id, at, rank, metric_label, metric_value, metric_num) VALUES (?, ?, ?, ?, ?, ?)').run(Number(o.item_id), Number(o.at), (o.rank as number | null) ?? null, (o.metric_label as string | null) ?? null, (o.metric_value as string | null) ?? null, (o.metric_num as number | null) ?? null)
        db.prepare('UPDATE archived SET restored_at = ? WHERE item_id = ?').run(this.now(), it.id)
      }
      db.prepare('UPDATE archive_packs SET removed_local_at = NULL WHERE id = ?').run(id)
      db.exec('COMMIT')
    } catch (e) { db.exec('ROLLBACK'); throw e }
    return recs.length
  }
}

export { monthOf }
