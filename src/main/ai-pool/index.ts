import { join } from 'node:path'
import { IpcChannels } from '../../shared/ipc-contract'
import type { AiMode } from '../../shared/ai-pool'
import { cardActivity } from '../card-activity'
import { handleInvoke } from '../ipc/handle'
import { appKeys } from '../keys'
import { AiPoolService } from './pool-service'

export { AiPoolService, NIM_SERVICE, GLOBAL_KEY_ID, DEFAULT_RPM } from './pool-service'
export { KeyPool, NoKeyAvailableError, outcomeOf, type PoolKey, type CallOutcome, type Lease } from './key-pool'
export { PooledNimProvider, type KeyProviderFactory } from './pooled-provider'
export { poolEmbedder, EMBED_MODEL, EMBED_DIM, type Embedder, type EmbedInput } from './embed'
export { ModeProvider, LocalNotInstalledError, cloudUnavailable, type LocalModel } from './mode-provider'

let service: AiPoolService | null = null
/** The app's NVIDIA key pool (null before createAiPool ran). */
export const appAiPool = (): AiPoolService | null => service

const logLine = (detail: string): void => { cardActivity()?.append([{ t: Date.now(), kind: 'log', cardId: 'app', level: 'app', detail, source: { layer: 'main', method: 'ai-pool' } }]) }

/** Builds the pool (before the AI settings service, which takes it as its `pool`). */
export function createAiPool(userData: string, globalKey: () => Promise<string | null>): AiPoolService {
  service = new AiPoolService({ file: join(userData, 'ai-pool.json'), keys: appKeys, globalKey, log: logLine })
  const s = service
  // The key store starts a moment later (with the collections IPC): read the extra keys again once it is up.
  let tries = 0
  const load = (): void => { void s.refresh(); if (!appKeys() && ++tries < 30) setTimeout(load, 1000).unref?.() }
  load()
  return s
}

const ok = <T,>(value: T): { ok: true; value: T } => ({ ok: true, value })
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })

/** Settings → AI IPC. No channel returns a key value. Call after the key store is registered. */
export function registerAiPoolIpc(s: AiPoolService): void {
  const run = <T,>(f: () => Promise<T> | T) => async () => { try { return ok(await f()) } catch (e) { return fail(e) } }
  handleInvoke(IpcChannels.AiPoolView, async () => { try { await s.refresh(); return ok(s.view()) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.AiPoolAdd, async (q: { label?: string; value?: string; rpm?: number }) => run(() => s.add({ label: String(q?.label ?? ''), value: String(q?.value ?? ''), rpm: q?.rpm }))())
  handleInvoke(IpcChannels.AiPoolUpdate, async (q: { id?: string; rpm?: number; maxConcurrent?: number; enabled?: boolean }) => run(() => s.update(String(q?.id ?? ''), { rpm: q?.rpm, maxConcurrent: q?.maxConcurrent, enabled: q?.enabled }))())
  handleInvoke(IpcChannels.AiPoolRemove, async (q: { id?: string }) => run(() => s.remove(String(q?.id ?? '')))())
  handleInvoke(IpcChannels.AiPoolTest, async (q: { id?: string }) => run(() => s.test(String(q?.id ?? '')))())
  handleInvoke(IpcChannels.AiPoolSetMode, async (q: { mode?: AiMode }) => run(() => { s.setMode(q?.mode as AiMode); return s.mode() })())
  handleInvoke(IpcChannels.AiPoolAcknowledge, async () => run(() => { s.acknowledgeMultiAccount(); return true })())
}
