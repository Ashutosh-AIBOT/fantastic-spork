import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { bucketFor, BUCKETS, openPack, sealPack } from '../../src/main/archive/pack'
import { ArchiveService } from '../../src/main/archive/service'
import { repoIsPrivate } from '../../src/main/archive'
import { deriveKeys, type Backend } from '../../src/main/data-vault'
import { KnowledgeStore } from '../../src/main/knowledge/store'
import { search } from '../../src/main/knowledge/query'

const keys = deriveKeys(Buffer.alloc(32, 7))
const other = deriveKeys(Buffer.alloc(32, 9))
const RECS = [{ title: 'Rupee falls', snippet: 'Record low.', at: 1 }, { title: 'Monsoon ends', snippet: 'Early.', at: 2 }]

describe('archive packs: strong encryption on top of the vault', () => {
  it('round trip gives back exactly the records', () => {
    const { sealed } = sealPack(keys, 'bbc:2025-01:0:1', RECS)
    expect(openPack(keys, 'bbc:2025-01:0:1', sealed)).toEqual(RECS)
  })
  it('no plain text in the sealed bytes; the size shows only the bucket', () => {
    const { sealed } = sealPack(keys, 'p1', RECS)
    expect(sealed.toString('latin1')).not.toMatch(/Rupee falls|Monsoon ends/)
    expect(sealed.length).toBeGreaterThan(BUCKETS[0]!)
    expect(sealed.length).toBeLessThan(BUCKETS[0]! + 2000)
    expect(bucketFor(10)).toBe(BUCKETS[0])
  })
  it('a wrong vault key, any changed byte, or a pack renamed to another id never opens', () => {
    const { sealed } = sealPack(keys, 'p1', RECS)
    expect(() => openPack(other, 'p1', sealed)).toThrow()
    expect(() => openPack(keys, 'p2', sealed)).toThrow(/not pack p2/)
    for (const at of [10, sealed.length - 5, Math.floor(sealed.length / 2)]) {
      const bad = Buffer.from(sealed); bad[at] = bad[at]! ^ 1
      expect(() => openPack(keys, 'p1', bad)).toThrow()
    }
  })
  it('the same records sealed twice look completely different (fresh keys and nonces)', () => {
    const a = sealPack(keys, 'p1', RECS).sealed; const b = sealPack(keys, 'p1', RECS).sealed
    expect(a.subarray(0, 200).equals(b.subarray(0, 200))).toBe(false)
  })
})

/** A fake private (or public) repo. */
function fakeRepo(isPrivate = true, corrupt = false) {
  const store = new Map<string, Buffer>()
  const be: Backend & { repo: string; isPrivate: () => Promise<boolean> } = {
    label: 'fake', repo: 'yamiclaws/cosmic-archive-1',
    list: async () => new Set(store.keys()),
    putMany: async (objs) => { for (const o of objs) store.set(o.id, corrupt ? Buffer.concat([o.sealed, Buffer.from('x')]) : o.sealed) },
    get: async (id) => { const b = store.get(id); if (!b) throw new Error('404'); return b },
    isPrivate: async () => isPrivate
  }
  return { be, store }
}

describe('archive service: pack → upload → verify → remove (your click) → restore', () => {
  let dir: string; let ks: KnowledgeStore
  const OLD = Date.UTC(2025, 0, 15)
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'arch-')); ks = new KnowledgeStore(join(dir, 'k.db'), () => Date.UTC(2026, 10, 27))
    ks.ingest('bbc', [1, 2, 3].map((i) => ({ title: ['', 'Old budget vote passes', 'Old cricket final ends', 'Old election result in'][i]!, url: `https://bbc.ex/${i}`, publishedAt: new Date(OLD).toISOString(), snippet: `Old text ${i}.`, sourceId: 'bbc:f', siteId: 'bbc', hash: `o${i}`, fetchedAt: new Date(OLD).toISOString() })))
    ks.ingest('bbc', [{ title: 'New story today', url: 'https://bbc.ex/new', publishedAt: null, snippet: 'New.', sourceId: 'bbc:f', siteId: 'bbc', hash: 'n1', fetchedAt: new Date(Date.UTC(2026, 10, 27)).toISOString() }])
  })
  afterEach(() => { ks.close(); rmSync(dir, { recursive: true, force: true }) })
  const make = (repo = fakeRepo(), allowPublic = false) => new ArchiveService({ db: ks.db, keys: () => keys, backend: async () => repo.be, stagingDir: join(dir, 'staging'), now: () => Date.UTC(2026, 10, 27), allowPublic: () => allowPublic })

  it('offers only the old months, then archives, verifies and (on click) removes the bodies; search still finds the title', async () => {
    const a = make()
    expect(a.candidates(Date.UTC(2026, 0, 1))).toEqual([{ source: 'bbc', month: '2025-01', items: 3 }])
    const [id] = a.build('bbc', '2025-01')
    expect(readdirSync(join(dir, 'staging'))).toHaveLength(1)
    expect(() => a.removeLocal(id!)).toThrow(/uploaded and verified/)
    const p = await a.upload(id!)
    expect(p.verifiedAt).not.toBeNull()
    expect(readdirSync(join(dir, 'staging'))).toHaveLength(0)
    expect(a.removeLocal(id!)).toBe(3)
    expect((ks.db.prepare("SELECT COUNT(*) n FROM item_versions v JOIN items i ON i.id = v.item_id WHERE i.title LIKE 'Old %'").get() as { n: number }).n).toBe(0)
    expect(search(ks.db, null, 'old').length).toBe(0) // out of the agents' evidence and the summaries
    expect(search(ks.db, null, 'old', { includeArchived: true }).map((h) => h.archived)).toEqual([true, true, true]) // the card's search still finds them by title
    expect((ks.db.prepare("SELECT COUNT(*) n FROM items WHERE state = 'archive'").get() as { n: number }).n).toBe(3)
    expect(a.candidates(Date.UTC(2026, 0, 1))).toEqual([])
    expect((await a.remoteManifest()).map((m) => m.id)).toEqual([id])
  })

  it('restore brings back text and versions with the original times', async () => {
    const a = make()
    const [id] = a.build('bbc', '2025-01'); await a.upload(id!); a.removeLocal(id!)
    expect(await a.restore(id!)).toBe(3)
    const row = ks.db.prepare("SELECT snippet, state, first_seen_at FROM items WHERE title = 'Old cricket final ends'").get() as { snippet: string; state: string; first_seen_at: number }
    expect(row).toEqual({ snippet: 'Old text 2.', state: 'keep', first_seen_at: OLD })
    expect(search(ks.db, null, 'old').length).toBe(3)
  })

  it('a public repo is refused; a bad upload keeps the local data and the staged pack', async () => {
    const pub = make(fakeRepo(false))
    const [id] = pub.build('bbc', '2025-01')
    await expect(pub.upload(id!)).rejects.toThrow(/not a private repository/)
    const bad = make(fakeRepo(true, true))
    await expect(bad.upload(id!)).rejects.toThrow(/Verify failed/)
    expect(readdirSync(join(dir, 'staging'))).toHaveLength(1)
    expect(() => bad.removeLocal(id!)).toThrow()
  })

  it('a public repo works only after the person allowed it; what lands there is still sealed', async () => {
    const repo = fakeRepo(false); const a = make(repo, true)
    const [id] = a.build('bbc', '2025-01')
    expect((await a.upload(id!)).verifiedAt).not.toBeNull()
    for (const b of repo.store.values()) expect(b.toString('latin1')).not.toMatch(/Old budget vote|cricket final|bbc:2025-01/) // long strings: random padding can contain short ones by chance
  })

  it('privacy check: only GitHub saying private=true counts', async () => {
    const f = (status: number, body: unknown) => async () => ({ ok: status === 200, status, text: async () => '', json: async () => body })
    expect(await repoIsPrivate(f(200, { private: true }), 'a/b', 't')).toBe(true)
    expect(await repoIsPrivate(f(200, { private: false }), 'a/b', 't')).toBe(false)
    expect(await repoIsPrivate(f(404, {}), 'a/b', 't')).toBe(false)
  })
})
