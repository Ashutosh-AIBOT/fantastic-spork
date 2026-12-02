import { XomniVoiceChannels, type XomniVoiceConfigSave, type XomniVoiceTurnReq } from '../../shared/xomni-voice'
import { handleInvoke } from '../ipc/handle'
import { runVoiceTurn, type NimProviderFn } from './groq-voice'
import { XomniVoiceStore } from './store'

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })

export function registerXomniVoiceIpc(userData: string, nimProvider?: NimProviderFn): void {
  const store = new XomniVoiceStore(userData)
  handleInvoke(XomniVoiceChannels.ConfigGet, async () => { try { return { ok: true as const, value: store.getView() } } catch (e) { return fail(e) } })
  handleInvoke(XomniVoiceChannels.ConfigSave, async (patch: XomniVoiceConfigSave) => { try { return { ok: true as const, value: store.save(patch ?? {}) } } catch (e) { return fail(e) } })
  handleInvoke(XomniVoiceChannels.Turn, async (req: XomniVoiceTurnReq) => { try { return { ok: true as const, value: await runVoiceTurn(store, req, nimProvider) } } catch (e) { return fail(e) } })
}
