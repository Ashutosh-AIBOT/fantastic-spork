import { join } from 'node:path'
import { homedir } from 'node:os'
import { handleInvoke } from '../ipc/handle'
import { IpcChannels } from '../../shared/ipc-contract'
import type { WorkItem } from '../../shared/workspace'
import { WorkspaceStore } from './store'

export { WorkspaceStore } from './store'
let store: WorkspaceStore | null = null
/** The app's workspace (`~/.cosmic/workspace`). */
export const workspace = (dir = join(homedir(), '.cosmic', 'workspace')): WorkspaceStore => (store ??= new WorkspaceStore(dir))
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })

/** The pages' channels: list, read, change (pin, edit by hand) and delete. These are the owner's own clicks, so a delete here needs no approval; an agent's delete does (MCP tier approve). */
export function registerWorkspace(s: WorkspaceStore = workspace()): void {
  handleInvoke(IpcChannels.WorkspaceList, async () => { try { return { ok: true as const, value: s.list() } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.WorkspaceGet, async (id: string) => { try { const i = s.get(String(id)); return i ? { ok: true as const, value: i } : { ok: false as const, error: 'No such item.' } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.WorkspaceSave, async (raw: Partial<WorkItem>) => { try { const r = s.save(raw, 'owner'); return r.ok ? { ok: true as const, value: r.item } : { ok: false as const, error: r.error } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.WorkspaceDelete, async (id: string) => { try { return { ok: true as const, value: s.remove(String(id)) } } catch (e) { return fail(e) } })
}
