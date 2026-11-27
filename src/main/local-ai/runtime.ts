import { spawn as nodeSpawn, type ChildProcess } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { freemem } from 'node:os'
import { dirname, join } from 'node:path'
import { readSseContent, type NimChatMessage, type NimChatOptions, type NimChatResult, type NimStreamOptions } from '../dashboard/ai-provider'
import type { LocalModel } from '../ai-pool'
import { CONTEXT_TOKENS, DEFAULT_MAX_TOKENS, IDLE_STOP_MS, RAM_HEADROOM_MB, THREADS, type LocalModelId } from './catalog'
import { fitContext } from './context'
import type { LocalInstaller } from './installer'

export type LocalState = 'not-installed' | 'stopped' | 'starting' | 'running'
export interface LocalStatus { state: LocalState; model: string | null; pid: number | null; startedAt: number | null; lastUsedAt: number | null; lastError: string | null }

export interface RuntimeDeps {
  spawn?: (cmd: string, args: string[], opts: { env: NodeJS.ProcessEnv; stdio: 'ignore' }) => Pick<ChildProcess, 'pid' | 'kill' | 'once'>
  fetch?: typeof fetch
  freeMemMb?: () => number
  onBattery?: () => boolean
  allowOnBattery?: () => boolean
  freePort?: () => Promise<number>
  now?: () => number
  log?: (line: string) => void
}

const freePort = (): Promise<number> => new Promise((resolve, reject) => {
  const s = createServer(); s.unref(); s.on('error', reject)
  s.listen(0, '127.0.0.1', () => { const a = s.address(); s.close(() => resolve(typeof a === 'object' && a ? a.port : 0)) })
})

/** Linux: on battery when no mains supply reports online. */
export function linuxOnBattery(root = '/sys/class/power_supply'): boolean {
  try {
    const mains = readdirSync(root).filter((d) => { try { return readFileSync(join(root, d, 'type'), 'utf8').trim() === 'Mains' } catch { return false } })
    if (!mains.length) return false
    return !mains.some((d) => { try { return readFileSync(join(root, d, 'online'), 'utf8').trim() === '1' } catch { return false } })
  } catch { return false }
}

/**
 * The local model process (plan v4 §T): `llama-server` on 127.0.0.1, a random port and a random key, 4 threads, 4k
 * context, low priority. Started on the first local request, stopped after 5 min idle, on quit, and when memory gets
 * low. Never more than one. Refuses to start when free memory is too small, or on battery unless you allowed it.
 */
export class LocalRuntime implements LocalModel {
  private proc: Pick<ChildProcess, 'pid' | 'kill' | 'once'> | null = null
  private base = ''
  private key = ''
  private starting: Promise<void> | null = null
  private idleTimer: ReturnType<typeof setTimeout> | null = null
  private ramTimer: ReturnType<typeof setInterval> | null = null
  private inFlight = 0
  private st: LocalStatus = { state: 'stopped', model: null, pid: null, startedAt: null, lastUsedAt: null, lastError: null }
  private readonly d: Required<RuntimeDeps>

  constructor(private readonly installer: LocalInstaller, private readonly chosen: () => LocalModelId, deps: RuntimeDeps = {}) {
    this.d = {
      spawn: deps.spawn ?? ((c, a, o) => nodeSpawn(c, a, o)),
      fetch: deps.fetch ?? fetch,
      freeMemMb: deps.freeMemMb ?? (() => Math.round(freemem() / 1048576)),
      onBattery: deps.onBattery ?? (() => linuxOnBattery()),
      allowOnBattery: deps.allowOnBattery ?? (() => false),
      freePort: deps.freePort ?? freePort,
      now: deps.now ?? Date.now,
      log: deps.log ?? (() => undefined)
    }
  }

  installed(): boolean { return this.installer.runtimeReady() && this.installer.modelReady(this.chosen()) }
  label(): string { return this.installer.models[this.chosen()].label }
  status(): LocalStatus { return { ...this.st, state: !this.installed() ? 'not-installed' : this.st.state } }

  private async ensure(): Promise<void> {
    if (this.proc && this.st.state === 'running') return
    if (this.starting) return this.starting
    this.starting = this.start().finally(() => { this.starting = null })
    return this.starting
  }

  private async start(): Promise<void> {
    if (!this.installed()) throw new Error('The local model is not installed.')
    const m = this.installer.models[this.chosen()]
    const free = this.d.freeMemMb()
    if (free < m.ramMb + RAM_HEADROOM_MB) throw new Error(`Not enough free memory for the local model (${free} MB free, it needs about ${m.ramMb + RAM_HEADROOM_MB} MB). Close something, pick Tiny, or use Cloud.`)
    if (this.d.onBattery() && !this.d.allowOnBattery()) throw new Error('The laptop is on battery: the local model only starts on battery when you allow it in Settings → AI → Local model.')
    const port = await this.d.freePort()
    this.key = randomBytes(24).toString('hex')
    this.base = `http://127.0.0.1:${port}`
    const bin = this.installer.serverBin()
    const args = ['-n', '10', bin, '-m', this.installer.modelFile(this.chosen()), '--host', '127.0.0.1', '--port', String(port), '--api-key', this.key, '-t', String(THREADS), '-c', String(CONTEXT_TOKENS), '-np', '1', '--no-webui']
    this.st = { ...this.st, state: 'starting', model: m.label, lastError: null }
    const env = { ...process.env, LD_LIBRARY_PATH: [dirname(bin), process.env.LD_LIBRARY_PATH].filter(Boolean).join(':') }
    const p = this.d.spawn('nice', args, { env, stdio: 'ignore' })
    this.proc = p
    let exited = false
    p.once('exit', () => { exited = true; if (this.proc === p) { this.proc = null; this.clearTimers(); this.st = { ...this.st, state: 'stopped', pid: null } } })
    const deadline = this.d.now() + 90_000
    while (this.d.now() < deadline && !exited) {
      try { const r = await this.d.fetch(`${this.base}/health`, { headers: { Authorization: `Bearer ${this.key}` } }); if (r.ok) break } catch { /* not up yet */ }
      await new Promise((r) => setTimeout(r, 300))
    }
    if (exited || this.d.now() >= deadline) { this.stop('did not start'); throw new Error('The local model did not start (see the app log).') }
    this.st = { ...this.st, state: 'running', pid: p.pid ?? null, startedAt: this.d.now() }
    this.d.log(`local model started: ${m.label} (pid ${p.pid ?? '?'})`)
    this.ramTimer = setInterval(() => { if (this.inFlight === 0 && this.d.freeMemMb() < 500) this.stop('memory low') }, 30_000)
    this.ramTimer.unref?.()
  }

  private clearTimers(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer)
    if (this.ramTimer) clearInterval(this.ramTimer)
    this.idleTimer = null; this.ramTimer = null
  }

  private touch(): void {
    this.st.lastUsedAt = this.d.now()
    if (this.idleTimer) clearTimeout(this.idleTimer)
    this.idleTimer = setTimeout(() => { if (this.inFlight === 0) this.stop('idle 5 min') }, IDLE_STOP_MS)
    this.idleTimer.unref?.()
  }

  /** Stops the process (idle, low memory, quit, or you pressed Stop). */
  stop(reason = 'stopped'): void {
    this.clearTimers()
    const p = this.proc
    this.proc = null
    if (p) { try { p.kill('SIGTERM') } catch { /* gone */ } this.d.log(`local model stopped: ${reason}`) }
    this.st = { ...this.st, state: 'stopped', pid: null, lastError: reason === 'idle 5 min' || reason === 'stopped' || reason === 'quit' ? this.st.lastError : reason }
  }

  private body(messages: NimChatMessage[], opts: NimChatOptions, stream: boolean): string {
    const maxTokens = Math.min(opts.maxTokens ?? DEFAULT_MAX_TOKENS, 1024)
    return JSON.stringify({ messages: fitContext(messages, CONTEXT_TOKENS, maxTokens), max_tokens: maxTokens, temperature: opts.temperature ?? 0.2, stream })
  }

  async chat(messages: NimChatMessage[], opts: NimChatOptions = {}): Promise<NimChatResult> {
    await this.ensure()
    this.inFlight += 1
    try {
      const res = await this.d.fetch(`${this.base}/v1/chat/completions`, { method: 'POST', headers: { Authorization: `Bearer ${this.key}`, 'Content-Type': 'application/json' }, body: this.body(messages, opts, false), signal: AbortSignal.timeout(opts.timeoutMs ?? 180_000) })
      if (!res.ok) throw new Error(`local model http ${res.status}`)
      const b = (await res.json()) as { choices?: Array<{ message?: { content?: string } }>; usage?: { total_tokens?: number } }
      const content = b.choices?.[0]?.message?.content ?? ''
      if (!content.trim()) throw new Error('local model gave an empty answer')
      return { content, modelUsed: `local:${this.label()}`, tokens: b.usage?.total_tokens ?? 0 }
    } finally { this.inFlight -= 1; this.touch() }
  }

  async *streamChat(messages: NimChatMessage[], opts: NimStreamOptions = {}): AsyncGenerator<string> {
    await this.ensure()
    this.inFlight += 1
    try {
      const res = await this.d.fetch(`${this.base}/v1/chat/completions`, { method: 'POST', headers: { Authorization: `Bearer ${this.key}`, 'Content-Type': 'application/json', Accept: 'text/event-stream' }, body: this.body(messages, opts, true), signal: opts.signal })
      if (!res.ok || !res.body) throw new Error(`local model http ${res.status}`)
      yield* readSseContent(res.body, opts.signal)
    } finally { this.inFlight -= 1; this.touch() }
  }
}
