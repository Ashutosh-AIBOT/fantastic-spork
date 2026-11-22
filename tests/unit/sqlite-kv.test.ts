import { afterEach, describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { importFolder, openKv, openKvAt } from '../../src/main/storage/sqlite-kv'

const dirs: string[] = []
afterEach(async () => { await Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true }).catch(() => undefined))); dirs.length = 0 })
const tmp = async (): Promise<string> => { const d = await mkdtemp(join(tmpdir(), 'kv-')); dirs.push(d); return d }

describe('sqlite key-value store', () => {
  it('reads, overwrites and removes documents, and a missing one is null', async () => {
    const kv = openKv(join(await tmp(), 'a.db')); expect(await kv.read('x')).toBeNull()
    await kv.write('items/a.json', '[1]'); await kv.write('items/a.json', '[2]'); expect(await kv.read('items/a.json')).toBe('[2]'); expect(kv.count()).toBe(1)
    await kv.remove('items/a.json'); expect(await kv.read('items/a.json')).toBeNull(); kv.close()
  })
  it('lists like a folder: the names directly under a prefix, once each', async () => {
    const kv = openKv(join(await tmp(), 'b.db'))
    for (const k of ['history/site-a/2026-11-20.json', 'history/site-a/2026-11-21.json', 'history/site-b/2026-11-21.json', 'items/site-a.json', 'items/site-b.json', 'settings.json']) await kv.write(k, '{}')
    expect((await kv.list('history/')).sort()).toEqual(['history/site-a', 'history/site-b']); expect((await kv.list('history/site-a/')).sort()).toEqual(['history/site-a/2026-11-20.json', 'history/site-a/2026-11-21.json'])
    expect((await kv.list('items/')).sort()).toEqual(['items/site-a.json', 'items/site-b.json']); expect(await kv.list('nothing/')).toEqual([]); kv.close()
  })
  it('keeps what was written after it is closed and opened again', async () => {
    const f = join(await tmp(), 'c.db'); const a = openKv(f); await a.write('k', 'v'); a.close(); const b = openKv(f); expect(await b.read('k')).toBe('v'); b.close()
  })
  it('moves an old folder of files into the database once, keeps every document, and removes the folder only when all arrived', async () => {
    const root = await tmp(); await mkdir(join(root, 'website-scrapers', 'items'), { recursive: true }); await mkdir(join(root, 'website-scrapers', 'history', 's'), { recursive: true })
    await writeFile(join(root, 'website-scrapers', 'items', 'a.json'), '[{"t":1}]'); await writeFile(join(root, 'website-scrapers', 'history', 's', '2026-11-21.json'), '[2]'); await writeFile(join(root, 'website-scrapers', 'scope.json'), '{"paused":false}')
    const { kv, moved } = await openKvAt(root, 'website-scrapers')
    expect(moved).toBe(3); expect(existsSync(join(root, 'website-scrapers'))).toBe(false); expect(await kv.read('items/a.json')).toBe('[{"t":1}]'); expect(await kv.read('history/s/2026-11-21.json')).toBe('[2]'); expect(await kv.read('scope.json')).toBe('{"paused":false}')
    expect(await importFolder(kv, join(root, 'website-scrapers'))).toBe(0); kv.close()
  })
  it('leaves the folder alone when the database could not take everything', async () => {
    const root = await tmp(); await mkdir(join(root, 'f'), { recursive: true }); await writeFile(join(root, 'f', 'a.json'), '1')
    const kv = openKv(join(root, 'x.db')); const fake = { ...kv, writeMany: () => undefined, count: () => 0 }
    expect(await importFolder(fake, join(root, 'f'))).toBe(0); expect(existsSync(join(root, 'f', 'a.json'))).toBe(true); kv.close()
  })
})
