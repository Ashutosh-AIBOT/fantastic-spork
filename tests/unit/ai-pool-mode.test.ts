import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { KeyPool, NoKeyAvailableError } from '../../src/main/ai-pool/key-pool'
import { LocalNotInstalledError, ModeProvider, type LocalModel } from '../../src/main/ai-pool/mode-provider'
import { AiPoolService } from '../../src/main/ai-pool/pool-service'
import { PooledNimProvider } from '../../src/main/ai-pool/pooled-provider'
import { NimHttpError } from '../../src/main/dashboard/ai-provider'
import type { AiMode } from '../../src/shared/ai-pool'

const msg = [{ role: 'user' as const, content: 'q' }]
const fakeLocal = (installed = true): LocalModel & { calls: number } => ({
  calls: 0,
  installed: () => installed,
  label: () => 'Qwen 0.5B',
  async chat() { this.calls += 1; return { content: 'local answer', modelUsed: 'local:Qwen 0.5B', tokens: 1 } },
  async *streamChat() { yield 'lo'; yield 'cal' }
})
const cloud = (fail?: number | 'nokey') => ({
  chat: async () => { if (fail === 'nokey') throw new NoKeyAvailableError(null); if (fail) throw new NimHttpError(fail, `nim http ${fail}`); return { content: 'cloud answer', modelUsed: 'nvidia/big', tokens: 1 } },
  listModels: async () => ['nvidia/big'],
  streamChat: async function* () { if (fail) throw new NimHttpError(fail as number, 'x'); yield 'cl'; yield 'oud' }
})
const mp = (mode: AiMode, c: ReturnType<typeof cloud> | null, l: LocalModel | null, background = false) => new ModeProvider(c, l, () => mode, background, { modelPrimary: 'nvidia/big' })

describe('AI modes: Cloud / Hybrid / Local', () => {
  it('Cloud uses NVIDIA only; Local uses the laptop only, and says so in modelUsed', async () => {
    expect((await mp('cloud', cloud(), fakeLocal()).chat(msg)).content).toBe('cloud answer')
    expect((await mp('local', cloud(), fakeLocal()).chat(msg)).modelUsed).toBe('local:Qwen 0.5B')
  })

  it('Local without a downloaded model says how to get it (never a silent failure)', async () => {
    await expect(mp('local', cloud(), fakeLocal(false)).chat(msg)).rejects.toBeInstanceOf(LocalNotInstalledError)
  })

  it('Hybrid: NVIDIA first; when no key is ready, the network or the server fails, the laptop answers', async () => {
    const l = fakeLocal()
    expect((await mp('hybrid', cloud(), l).chat(msg)).content).toBe('cloud answer')
    expect(l.calls).toBe(0)
    for (const f of ['nokey', 503, 429] as const) expect((await mp('hybrid', cloud(f), l).chat(msg)).content).toBe('local answer')
    expect((await mp('hybrid', null, l).chat(msg)).content).toBe('local answer')
  })

  it('Hybrid never hides a bad request, and background work never heats the laptop (it waits for a key)', async () => {
    await expect(mp('hybrid', cloud(400), fakeLocal()).chat(msg)).rejects.toThrow(/400/)
    await expect(mp('hybrid', cloud('nokey'), fakeLocal(), true).chat(msg)).rejects.toBeInstanceOf(NoKeyAvailableError)
  })

  it('Hybrid streams locally only when NVIDIA failed before sending any text', async () => {
    const out: string[] = []
    for await (const p of mp('hybrid', cloud(503), fakeLocal()).streamChat(msg)) out.push(p)
    expect(out.join('')).toBe('local')
  })
})

describe('pool service: provider per mode, daily background cap', () => {
  let dir: string
  beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'ai-mode-')) })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))
  const service = async () => {
    const s = new AiPoolService({ file: join(dir, 'ai-pool.json'), keys: () => null, globalKey: async () => 'nvapi-MAIN-key-aaaaaaaaaaaaaaaaaaaa' })
    await s.refresh(); return s
  }

  it('Cloud → the pooled provider; Hybrid/Local → the mode provider; the mode survives a restart', async () => {
    const s = await service()
    expect(s.provider({ modelPrimary: 'm' })).toBeInstanceOf(PooledNimProvider)
    s.setMode('local')
    expect(s.provider({ modelPrimary: 'm' })).toBeInstanceOf(ModeProvider)
    expect((await service()).mode()).toBe('local')
  })

  it('Hybrid with no key and no local model has nothing to answer with (null, like no key today)', async () => {
    const s = new AiPoolService({ file: join(dir, 'ai-pool.json'), keys: () => null, globalKey: async () => null })
    await s.refresh(); s.setMode('hybrid')
    expect(s.provider({ modelPrimary: 'm' })).toBeNull()
    s.setLocal(fakeLocal())
    expect(s.provider({ modelPrimary: 'm' })).toBeInstanceOf(ModeProvider)
  })

  it('the background cap stops background calls for the day; your own calls go on', async () => {
    const t = { now: Date.UTC(2026, 10, 27, 9) }
    const pool = new KeyPool({ now: () => t.now })
    pool.setKeys([{ id: 'a', label: 'A', fingerprint: '…a', rpm: 100, maxConcurrent: 4 }])
    pool.backgroundDailyCap = 2
    for (let i = 0; i < 2; i += 1) (await pool.acquire('background', { deadlineMs: 0 })).done({ kind: 'ok' })
    await expect(pool.acquire('background', { deadlineMs: 0 })).rejects.toBeInstanceOf(NoKeyAvailableError)
    expect((await pool.acquire('interactive', { deadlineMs: 0 })).key.id).toBe('a')
    expect(pool.stats()).toMatchObject({ backgroundToday: 2, backgroundDailyCap: 2 })
    t.now = Date.UTC(2026, 10, 28, 0, 1)
    expect((await pool.acquire('background', { deadlineMs: 0 })).key.id).toBe('a')
  })
})

describe('answered by', () => {
  it('the service records who answered your last request (NVIDIA key or the laptop)', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'ai-by-'))
    const factory = () => ({ chat: async () => ({ content: 'c', modelUsed: 'm', tokens: 1 }), listModels: async () => [], streamChat: async function* () { yield 'x' } })
    const s = new AiPoolService({ file: join(dir, 'p.json'), keys: () => null, globalKey: async () => 'nvapi-MAIN-key-aaaaaaaaaaaaaaaaaaaa', factory })
    await s.refresh()
    await s.provider({ modelPrimary: 'nvidia/big' })!.chat(msg)
    expect(s.view().lastAnswer?.by).toBe('NVIDIA · Main key (AI settings) · nvidia/big')
    s.setLocal(fakeLocal()); s.setMode('local')
    await s.provider({ modelPrimary: 'nvidia/big' })!.chat(msg)
    expect(s.view().lastAnswer?.by).toBe('Local · Qwen 0.5B')
    rmSync(dir, { recursive: true, force: true })
  })
})
