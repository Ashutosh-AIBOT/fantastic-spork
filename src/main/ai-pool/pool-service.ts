import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { NimProvider, type NimProviderConfig } from '../dashboard/ai-provider'
import type { KeyStore } from '../keys'
import { atomicWriteFileSync } from '../storage/atomic-write'
import type { AiMode, AiPoolKeyView, AiPoolView, AiPriority } from '../../shared/ai-pool'
import { KeyPool, outcomeOf, type PoolKey } from './key-pool'
import { PooledNimProvider, type KeyProviderFactory } from './pooled-provider'
import { ModeProvider, type LocalModel } from './mode-provider'
import { EMBED_MODEL, poolEmbedder, type Embedder } from './embed'

export const NIM_SERVICE = 'nvidia-nim'
/** The key saved in the AI settings is always pool key 1 (no migration: it stays where it is). */
export const GLOBAL_KEY_ID = 'global'
export const DEFAULT_RPM = 40
export const DEFAULT_CONCURRENT = 4
const GRANT = { cardId: 'settings-ai', cardPath: [{ level: 'L1' as const, id: 'settings-ai', name: 'Settings → AI' }], includeChildren: false, agents: ['xomni' as const] }

interface KeyConfig { rpm?: number; maxConcurrent?: number; enabled?: boolean }
interface PoolFile { keys?: Record<string, KeyConfig>; mode?: AiMode; warnedMultiAccount?: boolean; backgroundShare?: number; backgroundDailyCap?: number | null }

const clampInt = (v: unknown, lo: number, hi: number, d: number): number => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d }

export interface AiPoolDeps {
  file: string
  keys: () => KeyStore | null
  /** The key saved in the AI settings (Global), or null. */
  globalKey: () => Promise<string | null>
  now?: () => number
  log?: (line: string) => void
  factory?: KeyProviderFactory
  sleep?: (ms: number) => Promise<void>
}

/**
 * Settings → AI → NVIDIA keys (plan v4 §S.1): the AI settings key plus any number of extra keys (kept encrypted in
 * the P16 KeyStore as service `nvidia-nim`), each with its own requests-per-minute and on/off. Builds the pooled
 * provider every AI feature uses.
 */
export class AiPoolService {
  readonly pool: KeyPool
  private secrets = new Map<string, string>()
  private members: AiPoolKeyView[] = []
  private local: LocalModel | null = null
  private currentMode: AiMode
  private lastAnswer: AiPoolView['lastAnswer'] = null
  private readonly answered = (by: string, ms: number): void => { this.lastAnswer = { by, ms, at: (this.deps.now ?? Date.now)() } }

  constructor(private readonly deps: AiPoolDeps) {
    this.pool = new KeyPool({ now: deps.now, log: deps.log, sleep: deps.sleep })
    const f = this.read()
    this.pool.backgroundShare = f.backgroundShare ?? 0.7
    this.pool.backgroundDailyCap = f.backgroundDailyCap ?? Number.POSITIVE_INFINITY
    this.currentMode = f.mode ?? 'cloud'
  }

  /** The laptop model (plan v4 §T); set once the local runtime exists. */
  setLocal(local: LocalModel | null): void { this.local = local }
  localInstalled(): boolean { return this.local?.installed() === true }

  private read(): PoolFile {
    if (!existsSync(this.deps.file)) return {}
    try { const v = JSON.parse(readFileSync(this.deps.file, 'utf8')) as unknown; return v && typeof v === 'object' ? (v as PoolFile) : {} } catch { return {} }
  }
  private write(patch: (f: PoolFile) => void): void {
    const f = this.read(); patch(f)
    mkdirSync(dirname(this.deps.file), { recursive: true, mode: 0o700 })
    atomicWriteFileSync(this.deps.file, JSON.stringify(f, null, 2), { mode: 0o600 })
  }

  /** Re-reads the keys (after any change in Settings or the AI settings key). */
  async refresh(): Promise<void> {
    const cfg = this.read().keys ?? {}
    const secrets = new Map<string, string>()
    const members: AiPoolKeyView[] = []
    const viewOf = (id: string, label: string, fingerprint: string, source: AiPoolKeyView['source']): AiPoolKeyView => {
      const c = cfg[id] ?? {}
      return { id, label, fingerprint, source, rpm: clampInt(c.rpm, 1, 10_000, DEFAULT_RPM), maxConcurrent: clampInt(c.maxConcurrent, 1, 64, DEFAULT_CONCURRENT), enabled: c.enabled !== false }
    }
    const global = await this.deps.globalKey().catch(() => null)
    if (global) { secrets.set(GLOBAL_KEY_ID, global); members.push(viewOf(GLOBAL_KEY_ID, 'Main key (AI settings)', `…${global.slice(-4)}`, 'global')) }
    const store = this.deps.keys()
    for (const k of store?.listService(NIM_SERVICE) ?? []) {
      const value = store!.serviceSecret(k.id, NIM_SERVICE)
      if (!value || [...secrets.values()].includes(value)) continue // unreadable here, or the same key twice
      secrets.set(k.id, value); members.push(viewOf(k.id, k.label, k.fingerprint, 'pool'))
    }
    this.secrets = secrets
    this.members = members
    this.pool.setKeys(members.filter((m) => m.enabled).map((m): PoolKey => ({ id: m.id, label: m.label, fingerprint: m.fingerprint, rpm: m.rpm, maxConcurrent: m.maxConcurrent })))
  }

  view(): AiPoolView {
    const f = this.read()
    return { keys: this.members, stats: this.pool.stats(), mode: this.currentMode, warnedMultiAccount: f.warnedMultiAccount === true, local: this.local?.installed() ? this.local.label() : null, lastAnswer: this.lastAnswer }
  }

  mode(): AiMode { return this.currentMode }
  setMode(mode: AiMode): void { if (!['cloud', 'hybrid', 'local'].includes(mode)) throw new Error('Unknown AI mode.'); this.write((f) => { f.mode = mode }); this.currentMode = mode }
  setBackgroundDailyCap(cap: number | null): void { const c = cap === null ? null : clampInt(cap, 0, 1_000_000, 2000); this.pool.backgroundDailyCap = c ?? Number.POSITIVE_INFINITY; this.write((f) => { f.backgroundDailyCap = c }) }
  setBackgroundShare(share: number): void { const s = Math.min(0.95, Math.max(0.1, Number(share) || 0.7)); this.pool.backgroundShare = s; this.write((f) => { f.backgroundShare = s }) }
  acknowledgeMultiAccount(): void { this.write((f) => { f.warnedMultiAccount = true }) }

  async add(input: { label: string; value: string; rpm?: number }): Promise<AiPoolKeyView> {
    const store = this.deps.keys()
    if (!store) throw new Error('The key store is not ready yet.')
    const value = input.value.trim()
    if (!/^[\w.-]{20,512}$/.test(value)) throw new Error('That does not look like an NVIDIA key (nvapi-…).')
    if ([...this.secrets.values()].includes(value)) throw new Error('This key is already in the list.')
    const k = store.add({ label: input.label.trim() || `NVIDIA key ${this.members.length + 1}`, service: NIM_SERVICE, value, grant: GRANT })
    if (input.rpm !== undefined) this.write((f) => { f.keys = { ...f.keys, [k.id]: { ...f.keys?.[k.id], rpm: clampInt(input.rpm, 1, 10_000, DEFAULT_RPM) } } })
    await this.refresh()
    return this.members.find((m) => m.id === k.id)!
  }

  async update(id: string, patch: { rpm?: number; maxConcurrent?: number; enabled?: boolean }): Promise<AiPoolKeyView> {
    if (!this.members.some((m) => m.id === id)) throw new Error('No such key.')
    this.write((f) => {
      const c = { ...f.keys?.[id] }
      if (patch.rpm !== undefined) c.rpm = clampInt(patch.rpm, 1, 10_000, DEFAULT_RPM)
      if (patch.maxConcurrent !== undefined) c.maxConcurrent = clampInt(patch.maxConcurrent, 1, 64, DEFAULT_CONCURRENT)
      if (patch.enabled !== undefined) c.enabled = patch.enabled === true
      f.keys = { ...f.keys, [id]: c }
    })
    await this.refresh()
    return this.members.find((m) => m.id === id)!
  }

  /** Removes an extra key (the main key is removed in the AI settings). */
  async remove(id: string): Promise<boolean> {
    if (id === GLOBAL_KEY_ID) throw new Error('The main key is changed in the AI settings above.')
    const done = this.deps.keys()?.remove(id) ?? false
    this.write((f) => { if (f.keys) delete f.keys[id] })
    await this.refresh()
    return done
  }

  /** One small call (the model list) with that key; a good answer clears its cooling / drained / rejected state. */
  async test(id: string): Promise<{ ok: boolean; error?: string; models?: number }> {
    const secret = this.secrets.get(id)
    if (!secret) return { ok: false, error: 'No such key, or it cannot be read on this computer.' }
    const factory = this.deps.factory ?? ((c: NimProviderConfig) => new NimProvider(c))
    try {
      const models = await factory({ apiKey: secret, modelPrimary: 'test', timeoutMs: 15_000 }).listModels()
      this.pool.reset(id)
      return { ok: true, models: models.length }
    } catch (err) {
      const o = outcomeOf(err)
      const why = o.kind === 'invalid' ? 'NVIDIA rejected this key.' : o.kind === 'rate-limited' ? 'Rate limited right now; it will be used again when it cools down.' : o.kind === 'drained' ? 'No credit left on this key.' : err instanceof Error ? err.message : String(err)
      return { ok: false, error: why }
    }
  }

  secretOf = (id: string): string | null => this.secrets.get(id) ?? null

  /** NVIDIA embeddings through the pool, or null in Local mode / with no key (search then uses keywords alone). */
  embedder(fetchFn?: typeof fetch): { model: string; embed: Embedder } | null {
    if (this.currentMode === 'local' || this.pool.size === 0) return null
    return { model: EMBED_MODEL, embed: poolEmbedder(this.pool, this.secretOf, fetchFn) }
  }

  /**
   * The provider for the current mode (null when nothing can answer: no key and no local model).
   * Cloud: the pooled NVIDIA provider. Hybrid / Local: a ModeProvider over the pool and the laptop model. In Hybrid
   * your own requests wait at most 3 s for a key before the laptop model answers.
   */
  provider(config: Omit<NimProviderConfig, 'apiKey'>, priority: AiPriority = 'interactive'): NimProvider | null {
    const mode = this.currentMode
    const waitMs = mode === 'hybrid' && priority === 'interactive' ? 3000 : 20_000
    const pooled = this.pool.size ? new PooledNimProvider(this.pool, this.secretOf, config, priority, this.deps.factory, waitMs) : null
    if (pooled && priority === 'interactive') pooled.onAnswered = this.answered
    if (mode === 'cloud') return pooled
    if (!pooled && !this.localInstalled() && mode === 'hybrid') return null
    const m = new ModeProvider(pooled, this.local, () => this.currentMode, priority === 'background', config)
    if (priority === 'interactive') m.onAnswered = this.answered
    return m
  }
}
