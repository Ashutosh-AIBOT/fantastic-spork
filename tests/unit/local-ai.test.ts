import { createHash } from 'node:crypto'
import { EventEmitter } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ModelArtifact, RuntimeArtifact } from '../../src/main/local-ai/catalog'
import { MODELS, RUNTIME } from '../../src/main/local-ai/catalog'
import { approxTokens, fitContext } from '../../src/main/local-ai/context'
import { LocalInstaller } from '../../src/main/local-ai/installer'
import { linuxOnBattery, LocalRuntime } from '../../src/main/local-ai/runtime'

const sha = (b: Buffer): string => createHash('sha256').update(b).digest('hex')
const MODEL_BYTES = Buffer.from('GGUF fake model bytes '.repeat(50))
const RT_BYTES = Buffer.from('fake runtime archive')
const runtime: RuntimeArtifact = { ...RUNTIME, url: 'https://x/rt.tgz', sha256: sha(RT_BYTES), size: RT_BYTES.length }
const models = { tiny: { ...MODELS.tiny, url: 'https://x/tiny.gguf', sha256: sha(MODEL_BYTES), size: MODEL_BYTES.length }, small: { ...MODELS.small, url: 'https://x/small.gguf' } } as Record<'tiny' | 'small', ModelArtifact>

/** A download server that honours Range, and can cut the first response short. */
function fakeFetch(opts: { cutFirst?: number; corrupt?: boolean } = {}) {
  let first = true
  const calls: Array<{ url: string; range?: string }> = []
  const f = vi.fn(async (url: string, init?: RequestInit) => {
    const range = (init?.headers as Record<string, string> | undefined)?.Range
    calls.push({ url, range })
    let body = url.endsWith('.tgz') ? RT_BYTES : MODEL_BYTES
    if (opts.corrupt) body = Buffer.from(body.toString().replace('fake', 'evil'))
    let status = 200
    if (range) { body = body.subarray(Number(/bytes=(\d+)-/.exec(range)![1])); status = 206 }
    if (first && opts.cutFirst && url.endsWith('.gguf')) { first = false; return new Response(new ReadableStream({ start(c) { c.enqueue(body.subarray(0, opts.cutFirst)); setTimeout(() => c.error(new Error('network cut')), 30) } }), { status }) }
    return new Response(body, { status })
  })
  return { f, calls }
}
const fakeExtract = async (_a: string, into: string): Promise<void> => { mkdirSync(join(into, runtime.dir), { recursive: true }); writeFileSync(join(into, runtime.dir, 'llama-server'), '#!fake') }

describe('local model: download only on request, pinned and checked', () => {
  let dir: string
  beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'local-ai-')) })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  it('before you click Download nothing is on disk; after it, runtime + model are ready', async () => {
    const { f } = fakeFetch()
    const ins = new LocalInstaller(join(dir, '40-models'), { fetch: f as never, extract: fakeExtract, runtime, models })
    expect(existsSync(ins.dir)).toBe(false)
    expect(ins.installedModels()).toEqual([])
    await ins.install('tiny')
    expect(ins.runtimeReady() && ins.modelReady('tiny')).toBe(true)
    expect(readdirSync(ins.dir).filter((n) => n.endsWith('.part') || n.endsWith('.tar.gz'))).toEqual([])
    ins.remove()
    expect(ins.installedModels()).toEqual([])
    expect(ins.runtimeReady()).toBe(false)
  })

  it('a broken download resumes where it stopped (HTTP Range)', async () => {
    const { f, calls } = fakeFetch({ cutFirst: 100 })
    const ins = new LocalInstaller(dir, { fetch: f as never, extract: fakeExtract, runtime: { ...runtime }, models })
    await expect(ins.install('tiny')).rejects.toThrow()
    await ins.install('tiny')
    expect(calls.some((c) => c.range && /bytes=\d+-/.test(c.range))).toBe(true)
    expect(ins.modelReady('tiny')).toBe(true)
  })

  it('a file that does not match its pinned SHA-256 is deleted and never installed or run', async () => {
    const { f } = fakeFetch({ corrupt: true })
    const extract = vi.fn(fakeExtract)
    const ins = new LocalInstaller(dir, { fetch: f as never, extract, runtime, models })
    await expect(ins.install('tiny')).rejects.toThrow(/checksum/)
    expect(extract).not.toHaveBeenCalled()
    expect(readdirSync(dir).filter((n) => !n.startsWith('runtime'))).toEqual([])
  })

  it('the catalog is pinned: exact release, exact model revisions, 64-hex hashes', () => {
    expect(RUNTIME.url).toContain('/releases/download/b12292/')
    for (const m of Object.values(MODELS)) { expect(m.sha256).toMatch(/^[0-9a-f]{64}$/); expect(m.url).toMatch(/\/resolve\/[0-9a-f]{40}\//); expect(m.licence).toBe('Apache-2.0') }
  })
})

class FakeProc extends EventEmitter { pid = 4242; killed = false; kill = vi.fn(() => { this.killed = true; this.emit('exit', 0); return true }) }

describe('local model process: on demand, inside the laptop limits', () => {
  let dir: string; let ins: LocalInstaller
  beforeEach(async () => {
    dir = mkdtempSync(join(tmpdir(), 'local-rt-'))
    ins = new LocalInstaller(dir, { fetch: fakeFetch().f as never, extract: fakeExtract, runtime, models })
    await ins.install('tiny')
  })
  afterEach(() => { vi.useRealTimers(); rmSync(dir, { recursive: true, force: true }) })

  const make = (o: { free?: number; battery?: boolean; allow?: boolean } = {}) => {
    const procs: FakeProc[] = []
    const spawn = vi.fn((_c: string, args: string[]) => { const p = new FakeProc(); procs.push(p); void args; return p as never })
    const fetchFn = vi.fn(async (url: string) => url.endsWith('/health') ? new Response('{}', { status: 200 }) : new Response(JSON.stringify({ choices: [{ message: { content: 'yes, working' } }], usage: { total_tokens: 9 } }), { status: 200 }))
    const rt = new LocalRuntime(ins, () => 'tiny', { spawn, fetch: fetchFn as never, freeMemMb: () => o.free ?? 1600, onBattery: () => o.battery ?? false, allowOnBattery: () => o.allow ?? false, freePort: async () => 51234 })
    return { rt, spawn, procs, fetchFn }
  }

  it('nothing runs until the first local request; then one low-priority server on 127.0.0.1 with a key', async () => {
    const { rt, spawn } = make()
    expect(rt.status().state).toBe('stopped')
    const r = await rt.chat([{ role: 'user', content: 'hi' }])
    expect(r).toMatchObject({ content: 'yes, working', modelUsed: 'local:Qwen2.5 0.5B (Tiny)' })
    const [cmd, args] = spawn.mock.calls[0]!
    expect(cmd).toBe('nice')
    expect(args).toEqual(expect.arrayContaining(['-n', '10', '--host', '127.0.0.1', '--port', '51234', '-t', '4', '-c', '4096', '--api-key']))
    await rt.chat([{ role: 'user', content: 'again' }])
    expect(spawn).toHaveBeenCalledTimes(1)
    expect(rt.status()).toMatchObject({ state: 'running', pid: 4242 })
  })

  it('refuses to start with too little free memory, or on battery unless you allowed it', async () => {
    await expect(make({ free: 900 }).rt.chat([{ role: 'user', content: 'x' }])).rejects.toThrow(/Not enough free memory/)
    await expect(make({ battery: true }).rt.chat([{ role: 'user', content: 'x' }])).rejects.toThrow(/battery/)
    expect((await make({ battery: true, allow: true }).rt.chat([{ role: 'user', content: 'x' }])).content).toBe('yes, working')
  })

  it('stops itself after 5 minutes without a request', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] })
    const { rt, procs } = make()
    await rt.chat([{ role: 'user', content: 'x' }])
    vi.advanceTimersByTime(4 * 60_000)
    expect(rt.status().state).toBe('running')
    vi.advanceTimersByTime(61_000)
    expect(procs[0]!.kill).toHaveBeenCalled()
    expect(rt.status().state).toBe('stopped')
  })

  it('not installed = says so (state not-installed), never starts', () => {
    const empty = new LocalInstaller(join(dir, 'none'), { runtime, models })
    const rt = new LocalRuntime(empty, () => 'tiny')
    expect(rt.installed()).toBe(false)
    expect(rt.status().state).toBe('not-installed')
  })
})

describe('fitting into the 4k context; battery detection', () => {
  it('keeps the system message and the question, drops old turns, shortens the evidence', () => {
    const evidence = 'E'.repeat(30_000)
    const out = fitContext([{ role: 'system', content: 'rules' }, { role: 'user', content: 'old q' }, { role: 'assistant', content: 'old a' }, { role: 'user', content: `${evidence}\nQ: what now?` }], 4096, 512)
    expect(out[0]).toEqual({ role: 'system', content: 'rules' })
    expect(out.at(-1)!.role).toBe('user')
    expect(out.map((m) => m.content).join('')).not.toContain('old q')
    expect(out.reduce((n, m) => n + approxTokens(m.content) + 4, 0)).toBeLessThanOrEqual(4096 - 512)
  })

  it('reads /sys power supplies: mains online = not on battery', () => {
    const root = mkdtempSync(join(tmpdir(), 'ps-'))
    mkdirSync(join(root, 'AC0')); writeFileSync(join(root, 'AC0', 'type'), 'Mains\n'); writeFileSync(join(root, 'AC0', 'online'), '1\n')
    expect(linuxOnBattery(root)).toBe(false)
    writeFileSync(join(root, 'AC0', 'online'), '0\n')
    expect(linuxOnBattery(root)).toBe(true)
    rmSync(root, { recursive: true, force: true })
  })
})
