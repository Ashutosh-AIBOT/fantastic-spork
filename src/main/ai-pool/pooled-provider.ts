import { NimProvider, type NimChatMessage, type NimChatOptions, type NimChatResult, type NimProviderConfig, type NimStreamOptions } from '../dashboard/ai-provider'
import type { AiPriority } from '../../shared/ai-pool'
import { outcomeOf, retriable, type KeyPool } from './key-pool'

/** Makes the one-key provider for a key (tests inject a fake). */
export type KeyProviderFactory = (config: NimProviderConfig) => Pick<NimProvider, 'chat' | 'streamChat' | 'listModels'>

const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e))

/**
 * A NimProvider that spreads calls over the key pool (plan v4 §S.1). Same API as NimProvider, so every caller
 * (Xomni, card agents, insights, site chat) gets the pool without changing. A call that fails because of its key
 * (429, no credit, rejected, 5xx, network) is retried once on another key; then the fallback model is tried, like
 * NimProvider does. A stream is never retried after it has sent text, so output is never doubled.
 */
export class PooledNimProvider extends NimProvider {
  private readonly perKey = new Map<string, ReturnType<KeyProviderFactory>>()
  /** Told who answered each call ("NVIDIA · Account 2 · <model>"), for the "answered by" line. */
  onAnswered?: (by: string, ms: number) => void
  private readonly base: Omit<NimProviderConfig, 'apiKey' | 'modelPrimary' | 'modelFallback'>

  constructor(
    private readonly pool: KeyPool,
    private readonly secretOf: (keyId: string) => string | null,
    config: Omit<NimProviderConfig, 'apiKey'>,
    private readonly priority: AiPriority = 'interactive',
    private readonly factory: KeyProviderFactory = (c) => new NimProvider(c),
    private readonly waitMs = 20_000
  ) {
    super({ ...config, apiKey: 'pooled' })
    const { modelPrimary: _p, modelFallback: _f, ...rest } = config
    this.base = rest
  }

  /** The same provider at another priority (background jobs use `background`). */
  withPriority(priority: AiPriority): PooledNimProvider {
    return new PooledNimProvider(this.pool, this.secretOf, { ...this.base, modelPrimary: this.modelPrimary, modelFallback: this.modelFallback }, priority, this.factory, this.waitMs)
  }

  private providerFor(keyId: string, model: string): ReturnType<KeyProviderFactory> {
    const secret = this.secretOf(keyId)
    if (!secret) throw Object.assign(new Error('key unreadable on this machine'), { status: 401 })
    const cacheKey = `${keyId}\u0000${model}\u0000${secret.slice(-6)}`
    let p = this.perKey.get(cacheKey)
    if (!p) { p = this.factory({ ...this.base, apiKey: secret, modelPrimary: model }); this.perKey.set(cacheKey, p) }
    return p
  }

  /** One model, up to two keys. */
  private async onModel<T>(model: string, run: (p: ReturnType<KeyProviderFactory>) => Promise<T>, signal?: AbortSignal): Promise<T> {
    const tried = new Set<string>()
    let last: unknown
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const lease = await this.pool.acquire(this.priority, { exclude: tried, signal, deadlineMs: this.waitMs }).catch((e: unknown) => { if (attempt === 0) throw e; throw last })
      tried.add(lease.key.id)
      const t0 = Date.now()
      try {
        const out = await run(this.providerFor(lease.key.id, model))
        lease.done({ kind: 'ok' })
        this.onAnswered?.(`NVIDIA · ${lease.key.label} · ${model}`, Date.now() - t0)
        return out
      } catch (err) {
        const o = outcomeOf(err)
        lease.done(o)
        last = err
        if (!retriable(o) || this.pool.size < 2) throw err
      }
    }
    throw last
  }

  private async withFallback<T>(run: (p: ReturnType<KeyProviderFactory>) => Promise<T>, signal?: AbortSignal): Promise<T> {
    let primaryError: unknown
    try { return await this.onModel(this.modelPrimary, run, signal) } catch (err) {
      primaryError = err
      if (!this.modelFallback || signal?.aborted || outcomeOf(err).kind === 'neutral') throw err
    }
    try { return await this.onModel(this.modelFallback, run, signal) } catch (err) {
      throw new Error(`nim primary failed (${errorMessage(primaryError)}); fallback failed (${errorMessage(err)})`)
    }
  }

  override async chat(messages: NimChatMessage[], opts: NimChatOptions = {}): Promise<NimChatResult> {
    return this.withFallback((p) => p.chat(messages, opts))
  }

  override async listModels(): Promise<string[]> {
    return this.onModel(this.modelPrimary, (p) => p.listModels())
  }

  override async *streamChat(messages: NimChatMessage[], opts: NimStreamOptions = {}): AsyncGenerator<string> {
    const models = this.modelFallback ? [this.modelPrimary, this.modelFallback] : [this.modelPrimary]
    const tried = new Set<string>()
    let last: unknown
    for (const model of models) {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        let lease
        try { lease = await this.pool.acquire(this.priority, { exclude: tried, signal: opts.signal, deadlineMs: this.waitMs }) } catch (e) { if (last) break; throw e }
        tried.add(lease.key.id)
        let emitted = false
        try {
          const t0 = Date.now()
          for await (const piece of this.providerFor(lease.key.id, model).streamChat(messages, opts)) { emitted = true; yield piece }
          lease.done({ kind: 'ok' })
          this.onAnswered?.(`NVIDIA · ${lease.key.label} · ${model}`, Date.now() - t0)
          return
        } catch (err) {
          const o = outcomeOf(err)
          lease.done(emitted ? { kind: o.kind === 'neutral' ? 'neutral' : 'error', message: errorMessage(err) } : o)
          if (emitted || opts.signal?.aborted || o.kind === 'neutral') throw err
          last = err
          if (!retriable(o)) break
        }
      }
      tried.clear()
    }
    throw last ?? new Error('nim stream failed')
  }
}
