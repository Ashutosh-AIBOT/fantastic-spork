import { IpcChannels } from '../../shared/ipc-contract'
import { TOOL_KEYS, type ToolKey } from './settings'
import { handleInvoke } from '../ipc/handle'
import { appKeys } from '../keys'
import { KNOWN_ACTIONS } from './connector'
import { refreshCatalogs } from './refresh'
import type { Toolbox } from './index'

/** The Toolbox screens of a card: switches, the two lists (search), the connector's state and the list download. */
export function registerToolboxIpc(tb: () => Toolbox): void {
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
  handleInvoke(IpcChannels.CollectionsToolboxConnectors, () => ({ ok: true as const, value: { installed: Boolean(tb().connector), tokenSaved: (appKeys()?.listService('github').length ?? 0) > 0, actions: KNOWN_ACTIONS.map((a) => ({ ...a })) } }))
}
