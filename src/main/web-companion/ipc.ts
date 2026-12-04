import { BrowserWindow } from 'electron'
import { WebCompanionChannels, type AllowedWebCard } from '../../shared/web-companion'
import { handleInvoke } from '../ipc/handle'
import type { NimProviderFn } from '../xomni-voice/groq-voice'
import type { XomniVoiceStore } from '../xomni-voice/store'
import { broadcastWebCompanionEvent, getWebCompanionRuntime, startWebCompanionServer } from './server'
import { WebCompanionStore } from './store'

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })

export function registerWebCompanionIpc(userData: string, voiceStore: XomniVoiceStore, nimProvider?: NimProviderFn): void {
  const store = new WebCompanionStore()
  const sendToWindows = (key: string, convs: unknown[]): void => {
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) win.webContents.send(WebCompanionChannels.SyncEvent, { key, convs })
    }
  }
  const deps = { store, voiceStore, userData, nimProvider, onSyncToElectron: sendToWindows }
  startWebCompanionServer(deps)

  handleInvoke(WebCompanionChannels.Status, async () => {
    try {
      const rt = getWebCompanionRuntime()
      return { ok: true as const, value: { ...rt, allowedCards: store.listAllowedCards() } }
    } catch (e) { return fail(e) }
  })

  handleInvoke(WebCompanionChannels.ToggleCard, async (card: Omit<AllowedWebCard, 'addedAt'>) => {
    try {
      const res = store.toggleCard(card)
      broadcastWebCompanionEvent(card.key)
      return { ok: true as const, value: res }
    } catch (e) { return fail(e) }
  })

  handleInvoke(WebCompanionChannels.SetPort, async (port: number) => {
    try {
      store.setPort(port)
      const rt = startWebCompanionServer(deps)
      return { ok: true as const, value: { ...rt, allowedCards: store.listAllowedCards() } }
    } catch (e) { return fail(e) }
  })
}
