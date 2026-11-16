import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AppSettingsStore } from '../../../src/main/app-settings'
import { DashboardSidebarStateStore } from '../../../src/main/dashboard/sidebar-state'

let dir: string
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'stores-')) })
afterEach(async () => { await rm(dir, { recursive: true, force: true }) })

describe('stores that now write atomically', () => {
  it('AppSettingsStore: many quick updates keep valid JSON, the last value, and no temp files', async () => {
    const file = join(dir, 'settings', 'app-settings.json')
    const store = new AppSettingsStore(file)
    await Promise.all(Array.from({ length: 15 }, (_, i) => store.set({ baseAppLayout: i % 2 ? 'none' : 'full' })))
    const onDisk = JSON.parse(await readFile(file, 'utf8')) as { baseAppLayout: string }
    expect(onDisk.baseAppLayout).toBe((await store.get()).baseAppLayout)
    expect((await readdir(join(dir, 'settings'))).filter((n) => n.endsWith('.tmp'))).toEqual([])
  })
  it('DashboardSidebarStateStore: updates persist across a new instance', async () => {
    const a = new DashboardSidebarStateStore(dir)
    await a.updateLeft('p1', { collapsed: true } as never)
    const b = new DashboardSidebarStateStore(dir)
    expect((await b.get('p1')).left).toMatchObject({ collapsed: true })
    expect((await readdir(dir, { recursive: true })).filter((n) => String(n).endsWith('.tmp'))).toEqual([])
  })

  it('AppSettingsStore: a corrupt settings file is set aside, defaults are used, saving still works', async () => {
    const file = join(dir, 'app-settings.json')
    await writeFile(file, '{"baseAppLayout": "ful')
    const store = new AppSettingsStore(file)
    expect((await store.get()).baseAppLayout).toBe('extended')
    await store.set({ baseAppLayout: 'none' })
    expect(JSON.parse(await readFile(file, 'utf8')).baseAppLayout).toBe('none')
    const kept = (await readdir(dir)).filter((n) => n.includes('.corrupt-'))
    expect(kept).toHaveLength(1)
    expect(await readFile(join(dir, kept[0]), 'utf8')).toBe('{"baseAppLayout": "ful')
  })
  it('DashboardSidebarStateStore: a corrupt file is set aside and the store starts empty', async () => {
    const store = new DashboardSidebarStateStore(dir)
    const files = (await readdir(dir, { recursive: true })).map(String)
    expect(files.filter((n) => n.includes('corrupt'))).toEqual([])
    const { sidebarStateFilePath } = await import('../../../src/main/dashboard/sidebar-state')
    await writeFile(sidebarStateFilePath(dir), 'oops')
    expect((await store.get('p9')).left).toBeDefined()
    expect((await readdir(dir, { recursive: true })).map(String).filter((n) => n.includes('.corrupt-'))).toHaveLength(1)
  })
})
