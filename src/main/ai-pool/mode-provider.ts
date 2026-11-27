import { NimProvider, type NimChatMessage, type NimChatOptions, type NimChatResult, type NimStreamOptions } from '../dashboard/ai-provider'
import type { AiMode } from '../../shared/ai-pool'
import { NoKeyAvailableError, outcomeOf } from './key-pool'

/** The model on this laptop (plan v4 §T), started on demand. `installed` is false until it was downloaded. */
export interface LocalModel {
  installed(): boolean
  label(): string
  chat(messages: NimChatMessage[], opts: NimChatOptions): Promise<NimChatResult>
  streamChat(messages: NimChatMessage[], opts: NimStreamOptions): AsyncGenerator<string>
}

type Cloud = Pick<NimProvider, 'chat' | 'streamChat' | 'listModels'>

export class LocalNotInstalledError extends Error {
  constructor() { super('The local model is not installed — download it in Settings → AI → Local model, or switch to Cloud.'); this.name = 'LocalNotInstalledError' }
}

/** Whether Hybrid should answer locally after this cloud failure (no key ready, network down, server error, timeout). */
export function cloudUnavailable(err: unknown): boolean {
  if (err instanceof NoKeyAvailableError) return true
  const o = outcomeOf(err)
  if (o.kind === 'neutral') return false
  return true
}

/**
 * The AI mode for one call (plan v4 §S): Cloud = NVIDIA pool; Local = the laptop model; Hybrid = NVIDIA first and the
 * laptop model when NVIDIA can't answer. Same API as NimProvider, so callers don't change. `modelUsed` says who
 * answered ("local:<model>") so a weaker local answer is never mistaken for a cloud one.
 * Background work (`background: true`) never goes to the laptop model in Hybrid: it waits for a key instead.
 */
export class ModeProvider extends NimProvider {
  constructor(
    private readonly cloud: Cloud | null,
    private readonly local: LocalModel | null,
    private readonly mode: () => AiMode,
    private readonly background = false,
    config: { modelPrimary: string; modelFallback?: string }
  ) {
    super({ apiKey: 'mode', modelPrimary: config.modelPrimary, modelFallback: config.modelFallback })
  }

  private localOrThrow(): LocalModel {
    if (!this.local?.installed()) throw new LocalNotInstalledError()
    return this.local
  }

  private cloudOrThrow(): Cloud {
    if (!this.cloud) throw new NoKeyAvailableError(null)
    return this.cloud
  }

  /** Told when the laptop model answered (cloud answers are reported by the pooled provider). */
  onAnswered?: (by: string, ms: number) => void

  private async localChat(messages: NimChatMessage[], opts: NimChatOptions): Promise<NimChatResult> {
    const t0 = Date.now()
    const r = await this.localOrThrow().chat(messages, opts)
    this.onAnswered?.(`Local · ${this.local!.label()}`, Date.now() - t0)
    return r
  }

  private async *localStream(messages: NimChatMessage[], opts: NimStreamOptions): AsyncGenerator<string> {
    const t0 = Date.now()
    yield* this.localOrThrow().streamChat(messages, opts)
    this.onAnswered?.(`Local · ${this.local!.label()}`, Date.now() - t0)
  }

  private hybridCanFallBack(): boolean { return !this.background && this.local?.installed() === true }

  override async chat(messages: NimChatMessage[], opts: NimChatOptions = {}): Promise<NimChatResult> {
    const mode = this.mode()
    if (mode === 'local') return this.localChat(messages, opts)
    if (mode === 'cloud') return this.cloudOrThrow().chat(messages, opts)
    try { return await this.cloudOrThrow().chat(messages, opts) } catch (err) {
      if (!this.hybridCanFallBack() || !cloudUnavailable(err)) throw err
      return this.localChat(messages, opts)
    }
  }

  override async *streamChat(messages: NimChatMessage[], opts: NimStreamOptions = {}): AsyncGenerator<string> {
    const mode = this.mode()
    if (mode === 'local') { yield* this.localStream(messages, opts); return }
    if (mode === 'cloud') { yield* this.cloudOrThrow().streamChat(messages, opts); return }
    let emitted = false
    try {
      for await (const piece of this.cloudOrThrow().streamChat(messages, opts)) { emitted = true; yield piece }
    } catch (err) {
      if (emitted || opts.signal?.aborted || !this.hybridCanFallBack() || !cloudUnavailable(err)) throw err
      yield* this.localStream(messages, opts)
    }
  }

  override async listModels(): Promise<string[]> {
    if (this.mode() === 'local') return this.local?.installed() ? [`local:${this.local.label()}`] : []
    return this.cloudOrThrow().listModels()
  }
}
