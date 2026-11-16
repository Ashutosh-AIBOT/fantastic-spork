import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AiSettingsService } from '../../../src/main/dashboard/ai-settings'
import { AiSettingsStore } from '../../../src/main/dashboard/ai-settings-store'
import { TabKeyStore } from '../../../src/main/dashboard/tab-key-store'

vi.mock('electron', () => ({ app: { getPath: () => '/tmp' } }))

const vault = { encrypt: (p: string) => Buffer.from(p).toString('base64'), decrypt: (b: string) => Buffer.from(b, 'base64').toString('utf8') }
const dirs: string[] = []
afterEach(async () => { await Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true }))); dirs.length = 0 })

async function setup() {
  const dir = await mkdtemp(join(tmpdir(), 'keyprio-')); dirs.push(dir)
  const store = new AiSettingsStore({ rootDir: dir, encryptionAvailable: true, vault })
  const tabKeys = new TabKeyStore(dir, vault)
  const svc = new AiSettingsService({ store, tabKeys, defaults: { chatModel: 'd/chat' } })
  return { store, tabKeys, svc }
}

describe('key priority through the settings service: tab, then card, then global', () => {
  it('with nothing set there is no key', async () => {
    const { svc } = await setup()
    expect(await svc.resolveSettings('card1', 'tabA')).toMatchObject({ apiKey: null, keyLevel: 'none', keySource: 'none' })
  })
  it('the global key is used when the card and tab have none', async () => {
    const { svc, store } = await setup()
    await store.saveGlobal({ apiKey: 'global-FAKE' })
    expect(await svc.resolveSettings('card1', 'tabA')).toMatchObject({ apiKey: 'global-FAKE', keyLevel: 'global', keySource: 'global' })
  })
  it('the card key beats the global key', async () => {
    const { svc, store } = await setup()
    await store.saveGlobal({ apiKey: 'global-FAKE' })
    await store.saveProject('card1', { apiKey: 'card-FAKE', useGlobal: false })
    expect(await svc.resolveSettings('card1', 'tabA')).toMatchObject({ apiKey: 'card-FAKE', keyLevel: 'card', keySource: 'project' })
  })
  it('the tab key beats both, only for that tab', async () => {
    const { svc, store, tabKeys } = await setup()
    await store.saveGlobal({ apiKey: 'global-FAKE' })
    await store.saveProject('card1', { apiKey: 'card-FAKE', useGlobal: false })
    await tabKeys.set('card1', 'tabA', 'tab-FAKE')
    expect(await svc.resolveSettings('card1', 'tabA')).toMatchObject({ apiKey: 'tab-FAKE', keyLevel: 'tab' })
    expect(await svc.resolveSettings('card1', 'tabB')).toMatchObject({ apiKey: 'card-FAKE', keyLevel: 'card' })
    expect(await svc.resolveSettings('card2', 'tabA')).toMatchObject({ apiKey: 'global-FAKE', keyLevel: 'global' })
  })
  it('removing the tab key falls back to the card key', async () => {
    const { svc, store, tabKeys } = await setup()
    await store.saveProject('card1', { apiKey: 'card-FAKE', useGlobal: false })
    await tabKeys.set('card1', 'tabA', 'tab-FAKE'); await tabKeys.set('card1', 'tabA', null)
    expect((await svc.resolveSettings('card1', 'tabA')).keyLevel).toBe('card')
  })
  it('callers that pass no tab behave exactly as before', async () => {
    const { svc, store, tabKeys } = await setup()
    await store.saveGlobal({ apiKey: 'global-FAKE' }); await tabKeys.set('card1', 'tabA', 'tab-FAKE')
    expect(await svc.resolveSettings('card1')).toMatchObject({ apiKey: 'global-FAKE', keyLevel: 'global' })
    expect(await svc.resolveSettings()).toMatchObject({ apiKey: 'global-FAKE' })
  })
  it('a provider is built from the tab key for that tab', async () => {
    const { svc, store, tabKeys } = await setup()
    await store.saveGlobal({ apiKey: 'global-FAKE' }); await tabKeys.set('card1', 'tabA', 'tab-FAKE')
    const a = await svc.getProvider('card1', 'tabA'); const b = await svc.getProvider('card1', 'tabB')
    expect(a).not.toBeNull(); expect(b).not.toBeNull(); expect(a).not.toBe(b)
  })
})
