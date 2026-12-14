import { ipcMain, BrowserWindow } from 'electron'
import { XomniVoiceChannels, type XomniVoiceConfigSave, type XomniVoiceGreetReq, type XomniVoiceTurnReq } from '../../shared/xomni-voice'
import { handleInvoke } from '../ipc/handle'
import { log } from '../logging'
import { listAudioOutputs, setAudioOutput, syncStreamsToDefaultSink } from './audio-devices'
import { registerWebCompanionIpc } from '../web-companion/ipc'
import { buildLiveGreeting } from './greet'
import { runVoiceTurn, type NimProviderFn } from './groq-voice'
import { prewarmJsWhisper } from './local-voice'
import { downloadVoiceModels, getVoiceModelsStatus } from './model-downloader'
import { predictTurnComplete } from './smart-turn'
import { XomniVoiceStore } from './store'
import { runStreamingVoiceTurn } from './stream-turn'

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })
const activeTurns = new Map<string, AbortController>()

export function registerXomniVoiceIpc(userData: string, nimProvider?: NimProviderFn): void {
  const store = new XomniVoiceStore(userData)
  registerWebCompanionIpc(userData, store, nimProvider)
  // Pre-warm greeting audio in background so clicking Live speaks immediately. The offline Whisper model
  // (~700 MB in this process) loads on first use; preloading it at start is opt-in with COSMIC_VOICE_PREWARM=1.
  setTimeout(() => {
    const cfg = store.readRaw()
    if (cfg.autoSpeak) {
      void buildLiveGreeting({ level: 'L1', cardId: 'app' }, true).catch(() => undefined)
      void buildLiveGreeting({ level: 'L11', cardId: 'profile-home:ashutosh' }, true).catch(() => undefined)
    }
    const prewarm = process.env.COSMIC_VOICE_PREWARM === '1'
    log.info('[VOICE] event=whisper_prewarm', { decision: prewarm ? 'start' : 'skip', reason: prewarm ? 'env_opt_in' : 'loads_on_first_use' })
    if (prewarm) prewarmJsWhisper()
  }, 1500)
  handleInvoke(XomniVoiceChannels.ConfigGet, async () => { try { return { ok: true as const, value: store.getView() } } catch (e) { return fail(e) } })
  handleInvoke(XomniVoiceChannels.ConfigSave, async (patch: XomniVoiceConfigSave) => { try { return { ok: true as const, value: store.save(patch ?? {}) } } catch (e) { return fail(e) } })
  handleInvoke(XomniVoiceChannels.Greet, async (req: XomniVoiceGreetReq) => { try { void syncStreamsToDefaultSink(); return { ok: true as const, value: await buildLiveGreeting(req ?? {}, store.readRaw().autoSpeak) } } catch (e) { return fail(e) } })
  handleInvoke(XomniVoiceChannels.TurnCheck, async (audioBase64: string) => { try { return { ok: true as const, value: await predictTurnComplete(Buffer.from(String(audioBase64 ?? ''), 'base64')) } } catch (e) { return fail(e) } })
  handleInvoke(XomniVoiceChannels.AudioOutputs, async () => { try { return { ok: true as const, value: await listAudioOutputs() } } catch (e) { return fail(e) } })
  handleInvoke(XomniVoiceChannels.AudioSetOutput, async (target: string) => { try { return { ok: true as const, value: await setAudioOutput(String(target ?? '')) } } catch (e) { return fail(e) } })
  handleInvoke(XomniVoiceChannels.ModelsStatus, async () => { try { return { ok: true as const, value: getVoiceModelsStatus() } } catch (e) { return fail(e) } })
  handleInvoke(XomniVoiceChannels.ModelsDownload, async () => {
    try {
      const res = await downloadVoiceModels((p) => {
        for (const w of BrowserWindow.getAllWindows()) {
          if (!w.isDestroyed()) w.webContents.send(XomniVoiceChannels.DownloadProgress, p)
        }
      })
      if (res.ready) prewarmJsWhisper()
      return { ok: true as const, value: res }
    } catch (e) { return fail(e) }
  })
  handleInvoke(XomniVoiceChannels.Turn, async (req: XomniVoiceTurnReq) => { try { return { ok: true as const, value: await runVoiceTurn(store, req, nimProvider) } } catch (e) { return fail(e) } })

  ipcMain.removeHandler(XomniVoiceChannels.TurnStream)
  ipcMain.handle(XomniVoiceChannels.TurnStream, async (event, req: XomniVoiceTurnReq) => {
    const turnId = req?.turnId || `vt_${Date.now()}`
    const ac = new AbortController()
    activeTurns.set(turnId, ac)
    try {
      const value = await runStreamingVoiceTurn(
        store,
        { ...req, turnId },
        (ev) => { if (!event.sender.isDestroyed()) event.sender.send(XomniVoiceChannels.StreamEvent, ev) },
        nimProvider,
        ac.signal,
        userData
      )
      return { ok: true as const, value }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      if (!event.sender.isDestroyed()) event.sender.send(XomniVoiceChannels.StreamEvent, { turnId, type: 'error', error: msg })
      return fail(e)
    } finally {
      activeTurns.delete(turnId)
    }
  })

  ipcMain.removeHandler(XomniVoiceChannels.TurnAbort)
  ipcMain.handle(XomniVoiceChannels.TurnAbort, async (_event, turnId: string) => {
    const ac = activeTurns.get(String(turnId ?? ''))
    if (ac) { ac.abort(); activeTurns.delete(String(turnId ?? '')); return { ok: true as const, value: true } }
    return { ok: true as const, value: false }
  })
}
