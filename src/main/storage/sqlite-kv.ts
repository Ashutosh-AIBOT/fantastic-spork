import { DatabaseSync } from 'node:sqlite'
import { mkdir, readFile, readdir, rm } from 'node:fs/promises'
import { dirname, join, relative, sep } from 'node:path'

/**
 * Small JSON documents in one SQLite file instead of tens of thousands of files (a 4 KB block each: the scraper's 51,000 files took 307 MB for 107 MB of data).
 * The same four calls as the file store, so the scraper engine does not change; a key is a path like `items/<website>.json`. One file, one transaction per write, no half-written documents.
 */
export interface Kv {
  read(key: string): Promise<string | null>
  write(key: string, text: string): Promise<void>
  /** The names directly under a prefix (like listing a folder): `history/` gives `history/<website>`, `history/<website>/` gives its days. */
  list(prefix: string): Promise<string[]>
  remove(key: string): Promise<void>
  count(): number
  /** Many documents in one transaction (an import). */
  writeMany(rows: ReadonlyArray<readonly [string, string]>): void
  close(): void
}

export function openKv(file: string): Kv {
  const db = new DatabaseSync(file)
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID')
  const get = db.prepare('SELECT value FROM kv WHERE key = ?'); const put = db.prepare('INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
  const del = db.prepare('DELETE FROM kv WHERE key = ?'); const range = db.prepare('SELECT key FROM kv WHERE key >= ? AND key < ?'); const total = db.prepare('SELECT COUNT(*) AS n FROM kv')
  return {
    read: async (key) => { const r = get.get(key) as { value: string } | undefined; return r ? r.value : null },
    write: async (key, text) => { put.run(key, text) },
    list: async (prefix) => {
      const out = new Set<string>()
      for (const r of range.all(prefix, `${prefix}￿`) as Array<{ key: string }>) { const rest = r.key.slice(prefix.length); const i = rest.indexOf('/'); out.add(`${prefix}${i < 0 ? rest : rest.slice(0, i)}`) }
      return [...out]
    },
    remove: async (key) => { del.run(key) },
    count: () => (total.get() as { n: number }).n,
    writeMany: (rows) => { db.exec('BEGIN'); try { for (const [k, v] of rows) put.run(k, v); db.exec('COMMIT') } catch (e) { db.exec('ROLLBACK'); throw e } },
    close: () => db.close()
  }
}

async function filesUnder(dir: string): Promise<string[]> {
  const out: string[] = []
  for (const e of await readdir(dir, { withFileTypes: true }).catch(() => [])) { const p = join(dir, e.name); if (e.isDirectory()) out.push(...(await filesUnder(p))); else out.push(p) }
  return out
}

/**
 * Moves the old folder of JSON files into the database, once: every file becomes a document under its path; the folder is removed only when the database holds at least as many documents as there were files
 * (otherwise it is left as it was and the next start tries again). Returns how many files were moved.
 */
export async function importFolder(kv: Kv, root: string): Promise<number> {
  const files = await filesUnder(root); if (files.length === 0) return 0
  for (let i = 0; i < files.length; i += 500) {
    const rows: Array<[string, string]> = []
    for (const f of files.slice(i, i + 500)) { try { rows.push([relative(root, f).split(sep).join('/'), await readFile(f, 'utf8')]) } catch { /* a file that cannot be read stays where it is */ } }
    kv.writeMany(rows)
  }
  if (kv.count() >= files.length) { await rm(root, { recursive: true, force: true }); return files.length }
  return 0
}

export async function openKvAt(userData: string, name: string): Promise<{ kv: Kv; moved: number }> {
  await mkdir(dirname(join(userData, `${name}.db`)), { recursive: true })
  const kv = openKv(join(userData, `${name}.db`)); const moved = await importFolder(kv, join(userData, name))
  return { kv, moved }
}
