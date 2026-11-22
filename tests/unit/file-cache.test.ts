import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, rm, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { FileCache } from '../../src/main/storage/file-cache'

type File = { projects: Array<{ id: string; system?: boolean }>; other?: string }
const dirs: string[] = []
afterEach(async () => { await Promise.all(dirs.map((d) => rm(d, { recursive: true }).catch(() => undefined))); dirs.length = 0 })
const setup = async (): Promise<{ file: string; cache: FileCache<File> }> => { const d = await mkdtemp(join(tmpdir(), 'fc-')); dirs.push(d); const file = join(d, 'm.json'); await writeFile(file, '{"projects":[{"id":"a"}]}'); return { file, cache: new FileCache<File>(file) } }

describe('FileCache', () => {
  it('has nothing until something is remembered, then answers without reading while the file is unchanged', async () => {
    const { cache } = await setup(); expect(await cache.get()).toBeNull()
    await cache.remember({ projects: [{ id: 'a' }] }); expect(await cache.get()).toEqual({ projects: [{ id: 'a' }] })
  })
  it('gives each caller its own copy: changing a project, another field or the list never reaches the cache; only system projects are shared', async () => {
    const { cache } = await setup(); const first = await cache.remember({ projects: [{ id: 'a' }, { id: 's', system: true }], other: 'x' }); first.projects.push({ id: 'b' }); first.projects[0]!.id = 'changed'; first.other = 'y'
    const second = (await cache.get())!; expect(second.projects.map((p) => p.id)).toEqual(['a', 's']); expect(second.other).toBe('x'); second.projects.length = 0; expect((await cache.get())!.projects).toHaveLength(2)
    expect((await cache.get())!.projects[1]).toBe((await cache.get())!.projects[1]) // the shared system project
  })
  it('forgets on request (after a write)', async () => {
    const { cache } = await setup(); await cache.remember({ projects: [{ id: 'a' }] }); cache.forget(); expect(await cache.get()).toBeNull()
  })
  it('lets go when the file changes (a write by anyone else) or goes away', async () => {
    const { file, cache } = await setup(); await cache.remember({ projects: [{ id: 'a' }] })
    await writeFile(file, '{"projects":[{"id":"a"},{"id":"zzz"}]}'); await utimes(file, new Date(), new Date(Date.now() + 5000)); expect(await cache.get()).toBeNull()
    await rm(file); expect(await cache.get()).toBeNull()
  })
})
