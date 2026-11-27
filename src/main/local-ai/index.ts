import { existsSync, readFileSync } from 'node:fs'
import { freemem } from 'node:os'
import { join } from 'node:path'
import { IpcChannels } from '../../shared/ipc-contract'
import type { LocalAiView, LocalModelId } from '../../shared/ai-pool'
import type { AiPoolService } from '../ai-pool'
import { cardActivity } from '../card-activity'
import { handleInvoke } from '../ipc/handle'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { workPath } from '../work-folder'
import { SMALL_NEEDS_FREE_MB } from './catalog'
import { LocalInstaller } from './installer'
import { LocalRuntime } from './runtime'

export { LocalInstaller, sha256File } from './installer'
export { LocalRuntime, linuxOnBattery, type LocalStatus } from './runtime'
export { fitContext, approxTokens } from './context'
export { MODELS, RUNTIME, type LocalModelId as CatalogModelId } from './catalog'

interface LocalSettings { model?: LocalModelId; allowOnBattery?: boolean }

export interface LocalAi { installer: LocalInstaller; runtime: LocalRuntime; settings: () => LocalSettings; save: (patch: LocalSettings) => void; view: () => LocalAiView }

const freeMb = (): number => Math.round(freemem() / 1048576)
const log = (detail: string): void => { cardActivity()?.append([{ t: Date.now(), kind: 'log', cardId: 'app', level: 'app', detail, source: { layer: 'main', method: 'local-ai' } }]) }

/** Builds the local model service; nothing is downloaded or started here. */
export function createLocalAi(userData: string, pool: AiPoolService | null, deps: { freeMemMb?: () => number } = {}): LocalAi {
  const file = join(userData, 'local-ai.json')
  const settings = (): LocalSettings => { try { return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as LocalSettings) : {} } catch { return {} } }
  const save = (patch: LocalSettings): void => atomicWriteFileSync(file, JSON.stringify({ ...settings(), ...patch }, null, 2), { mode: 0o600 })
  const installer = new LocalInstaller(workPath(userData, '40-models'))
  const chosen = (): LocalModelId => (settings().model === 'small' ? 'small' : 'tiny')
  const mem = deps.freeMemMb ?? freeMb
  const runtime = new LocalRuntime(installer, chosen, { allowOnBattery: () => settings().allowOnBattery === true, freeMemMb: mem, log })
  pool?.setLocal(runtime)
  const view = (): LocalAiView => {
    const st = runtime.status()
    const free = mem()
    return {
      state: st.state, chosen: chosen(), runtimeInstalled: installer.runtimeReady(), diskMb: Math.round(installer.diskBytes() / 1048576), freeMemMb: free,
      installing: installer.progress, pid: st.pid, lastUsedAt: st.lastUsedAt, lastError: st.lastError, allowOnBattery: settings().allowOnBattery === true, folder: installer.dir,
      models: Object.values(installer.models).map((m) => ({ id: m.id, label: m.label, sizeMb: Math.round(m.size / 1048576), ramMb: m.ramMb, licence: m.licence, can: m.can, installed: installer.modelReady(m.id), fits: m.id === 'tiny' || free >= SMALL_NEEDS_FREE_MB || installer.modelReady(m.id) }))
    }
  }
  return { installer, runtime, settings, save, view }
}

const ok = <T,>(value: T): { ok: true; value: T } => ({ ok: true, value })
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })
const modelId = (v: unknown): LocalModelId => { if (v !== 'tiny' && v !== 'small') throw new Error('Unknown local model.'); return v }

/** Settings → AI → Local model IPC. Install runs in the background; the page polls `status` for progress. */
export function registerLocalAiIpc(l: LocalAi): void {
  handleInvoke(IpcChannels.LocalAiStatus, async () => { try { return ok(l.view()) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.LocalAiInstall, async (q: { model?: LocalModelId }) => {
    try {
      const id = modelId(q?.model ?? 'tiny')
      l.save({ model: id })
      void l.installer.install(id).then(() => log(`local model installed: ${l.installer.models[id].label}`), (e: unknown) => log(`local model install failed: ${e instanceof Error ? e.message : String(e)}`))
      return ok(l.view())
    } catch (e) { return fail(e) }
  })
  handleInvoke(IpcChannels.LocalAiRemove, async (q: { model?: LocalModelId }) => { try { l.runtime.stop('removed'); l.installer.remove(q?.model ? modelId(q.model) : undefined); return ok(l.view()) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.LocalAiSelect, async (q: { model?: LocalModelId }) => { try { l.runtime.stop('model changed'); l.save({ model: modelId(q?.model) }); return ok(l.view()) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.LocalAiStop, async () => { l.runtime.stop('stopped'); return ok(l.view()) })
  handleInvoke(IpcChannels.LocalAiAllowBattery, async (q: { allow?: boolean }) => { l.save({ allowOnBattery: q?.allow === true }); return ok(l.view()) })
  handleInvoke(IpcChannels.LocalAiTest, async () => {
    try {
      const t = Date.now()
      const r = await l.runtime.chat([{ role: 'user', content: 'Reply with one short sentence: are you working?' }], { maxTokens: 40 })
      return ok({ reply: r.content.slice(0, 200), ms: Date.now() - t })
    } catch (e) { return fail(e) }
  })
  void import('electron').then(({ app }) => app?.on?.('will-quit', () => l.runtime.stop('quit'))).catch(() => undefined)
}
