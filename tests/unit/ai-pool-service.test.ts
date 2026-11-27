import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AiPoolService, GLOBAL_KEY_ID } from '../../src/main/ai-pool/pool-service'
import { PooledNimProvider, type KeyProviderFactory } from '../../src/main/ai-pool/pooled-provider'
import { NimHttpError } from '../../src/main/dashboard/ai-provider'
import { AiSettingsService } from '../../src/main/dashboard/ai-settings'
import { AiSettingsStore } from '../../src/main/dashboard/ai-settings-store'
import { KeyStore, type KeyCipher } from '../../src/main/keys/store'

const cipher: KeyCipher = { encrypt: (p) => Buffer.from([...p].reverse().join('')).toString('base64'), decrypt: (c) => [...Buffer.from(c, 'base64').toString()].reverse().join('') }
const MAIN = 'nvapi-MAIN-key-aaaaaaaaaaaaaaaaaaaa1111'
const K2 = 'nvapi-SECOND-key-bbbbbbbbbbbbbbbbbbb2222'
const K3 = 'nvapi-THIRD-key-ccccccccccccccccccccc3333'

describe('Settings → AI → NVIDIA keys (pool service)', () => {
  let dir: string; let keys: KeyStore; let global: string | null; let svc: AiPoolService; let used: string[]
  const factory: KeyProviderFactory = (c) => ({
    chat: async () => { used.push(c.apiKey); if (c.apiKey === 'bad') throw new NimHttpError(401, 'nim http 401'); return { content: 'ok', modelUsed: c.modelPrimary, tokens: 1 } },
    listModels: async () => { if (c.apiKey === K3) throw new NimHttpError(403, 'nim http 403'); return ['a', 'b'] },
    streamChat: async function* () { yield 'x' }
  })
  beforeEach(async () => {
    dir = mkdtempSync(join(tmpdir(), 'ai-pool-')); used = []; global = MAIN
    keys = new KeyStore(join(dir, 'card-keys.json'), cipher)
    svc = new AiPoolService({ file: join(dir, 'ai-pool.json'), keys: () => keys, globalKey: async () => global, factory })
    await svc.refresh()
  })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  it('the AI settings key is key 1; extra keys are added encrypted; values never in the view or the files', async () => {
    await svc.add({ label: 'Account 2', value: K2 })
    await svc.add({ label: 'Account 3', value: K3, rpm: 60 })
    const v = svc.view()
    expect(v.keys.map((k) => [k.id === GLOBAL_KEY_ID ? 'main' : k.label, k.rpm, k.source])).toEqual([['main', 40, 'global'], ['Account 2', 40, 'pool'], ['Account 3', 60, 'pool']])
    expect(v.stats.capacityRpm).toBe(140)
    const all = JSON.stringify(v) + readFileSync(join(dir, 'card-keys.json'), 'utf8') + readFileSync(join(dir, 'ai-pool.json'), 'utf8')
    for (const s of [MAIN, K2, K3]) expect(all).not.toContain(s)
    expect(v.keys[1]!.fingerprint).toBe('…2222')
  })

  it('refuses a duplicate or a non-key; the main key cannot be removed here', async () => {
    await expect(svc.add({ label: 'dup', value: MAIN })).rejects.toThrow(/already/)
    await expect(svc.add({ label: 'x', value: 'hello world' })).rejects.toThrow(/NVIDIA key/)
    await expect(svc.remove(GLOBAL_KEY_ID)).rejects.toThrow(/AI settings/)
  })

  it('turning a key off or removing it takes it out of the pool at once', async () => {
    const k = await svc.add({ label: 'two', value: K2 })
    await svc.update(k.id, { enabled: false })
    expect(svc.pool.size).toBe(1)
    await svc.update(k.id, { enabled: true, rpm: 100 })
    expect(svc.view().stats.capacityRpm).toBe(140)
    await svc.remove(k.id)
    expect(svc.view().keys).toHaveLength(1)
  })

  it('Test: a good key clears its state; a rejected key says so', async () => {
    const k3 = await svc.add({ label: 'three', value: K3 })
    expect(await svc.test(GLOBAL_KEY_ID)).toEqual({ ok: true, models: 2 })
    expect(await svc.test(k3.id)).toEqual({ ok: false, error: 'NVIDIA rejected this key.' })
  })

  it('the mode is kept (Cloud by default)', () => {
    expect(svc.mode()).toBe('cloud')
    svc.setMode('hybrid')
    expect(svc.view().mode).toBe('hybrid')
    expect(() => svc.setMode('turbo' as never)).toThrow()
  })

  it('AiSettingsService hands every global caller the pooled provider; with no key at all, none', async () => {
    const store = new AiSettingsStore({ rootDir: dir, encryptionAvailable: true, vault: { encrypt: (p: string) => Buffer.from(p).toString('base64'), decrypt: (b: string) => Buffer.from(b, 'base64').toString('utf8') } })
    await store.saveGlobal({ apiKey: MAIN })
    const ai = new AiSettingsService({ store, pool: svc, defaults: { chatModel: 'chat/model' } })
    await svc.add({ label: 'two', value: K2 })
    const p = await ai.getProvider()
    expect(p).toBeInstanceOf(PooledNimProvider)
    await p!.chat([{ role: 'user', content: 'q' }])
    await p!.chat([{ role: 'user', content: 'q' }])
    expect(new Set(used)).toEqual(new Set([MAIN, K2]))
    global = null; await svc.refresh(); keys.remove(svc.view().keys[0]!.id); await svc.refresh()
    await store.saveGlobal({ apiKey: null })
    expect(await ai.getProvider()).toBeNull()
  })
})
