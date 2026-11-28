import { IpcChannels } from '../../shared/ipc-contract'
import { TOOL_KEYS, type ToolKey } from './settings'
import { handleInvoke } from '../ipc/handle'
import { app } from 'electron'
import { join } from 'node:path'
import { buildPolicy, callAction, createTokenStore, githubGateway, KNOWN_ACTIONS } from './connector'
import { refreshCatalogs } from './refresh'
import type { Toolbox } from './index'

/** The Toolbox screens of a card: switches, the two lists (search), the connector's state and the list download. */
async function osCipher(): Promise<{ encrypt: (p: string) => string; decrypt: (c: string) => string }> {
  const { safeStorage } = await import('electron')
  return { encrypt: (p) => { if (!safeStorage.isEncryptionAvailable()) throw new Error('This computer has no secure key storage, so the token was not saved.'); return safeStorage.encryptString(p).toString('base64') }, decrypt: (c) => safeStorage.decryptString(Buffer.from(c, 'base64')) }
}
export function registerToolboxIpc(tb: () => Toolbox): void {
  let tokens: ReturnType<typeof createTokenStore> | null = null
  const store = async (): Promise<ReturnType<typeof createTokenStore>> => { if (!tokens) { const c = await osCipher(); tokens = createTokenStore(join(app.getPath('userData'), 'toolbox', 'github.token'), c) } return tokens }
  const attach = async (): Promise<void> => {
    const t = tb(); if (t.connector) return; const ts = await store(); const gw = githubGateway(() => ts.get())
    t.connector = (req) => { const s = t.settings(); return callAction(gw, buildPolicy({ ...s, enabled: true, tools: { ...s.tools, connector: true } }), req, () => undefined) } // the card's own switch was checked by the tool
  }
  handleInvoke(IpcChannels.CollectionsToolboxToken, async (r: unknown) => {
    try { const q = r as { token?: string; clear?: boolean }; const ts = await store(); if (q?.clear) ts.clear(); else if (typeof q?.token === 'string') ts.set(q.token); await attach(); return { ok: true as const, value: { tokenSaved: ts.has() } } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } }
  })
  void attach().catch(() => undefined)
  handleInvoke(IpcChannels.CollectionsToolboxView, (k: unknown) => ({ ok: true as const, value: tb().view(typeof k === 'string' ? k : undefined) }))
  handleInvoke(IpcChannels.CollectionsToolboxRefresh, async () => ({ ok: true as const, value: await refreshCatalogs(tb()) }))
  handleInvoke(IpcChannels.CollectionsToolboxSet, (r: unknown) => {
    const q = r as { cardKey?: string; key?: string; on?: boolean }
    if (!q?.cardKey || !TOOL_KEYS.includes(q.key as ToolKey)) return { ok: false as const, error: 'Unknown tool.' }
    tb().setCardTool(String(q.cardKey).slice(0, 200), q.key as ToolKey, q.on === true); return { ok: true as const, value: tb().view(String(q.cardKey)) }
  })
  handleInvoke(IpcChannels.CollectionsToolboxSearch, (r: unknown) => {
    const q = r as { kind?: string; query?: string; category?: string; limit?: number }; const o = { query: String(q?.query ?? '').slice(0, 200), category: q?.category ? String(q.category).slice(0, 80) : undefined, limit: Math.min(Number(q?.limit) || 25, 50) }
    return { ok: true as const, value: q?.kind === 'mcp' ? tb().findMcp(o) : tb().findApi(o) }
  })
  handleInvoke(IpcChannels.CollectionsToolboxConnectors, async () => ({ ok: true as const, value: { installed: true, tokenSaved: (await store()).has(), actions: KNOWN_ACTIONS.map((a) => ({ ...a })) } }))
}
