import { IpcChannels } from '../../shared/ipc-contract'
import type { ProtectedItemView, TrashItemView } from '../../shared/card-control'
import { safeDeleter } from '../../../security-scanner/cleanup/safe-delete'
import { handleInvoke } from '../ipc/handle'
import { log } from '../logging'

type Result<T> = { ok: true; value: T } | { ok: false; error: string }
const wrap = <T>(f: () => T): Result<T> => { try { return { ok: true, value: f() } } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e) } } }

/** The person's own controls for Protected Items and the Cosmic trash (Cleanup & Sync → Protected Items). */
export function registerProtectionIpc(): void {
  const del = safeDeleter()
  handleInvoke(IpcChannels.ProtectionList, async (): Promise<Result<ProtectedItemView[]>> => wrap(() => del.registry.list()))
  handleInvoke(IpcChannels.ProtectionAdd, async (req: { path: string; reason: string }): Promise<Result<ProtectedItemView>> =>
    wrap(() => { const item = del.registry.add(String(req?.path ?? ''), String(req?.reason ?? '')); log.security('protected item added', { path: item.path }); return item }))
  handleInvoke(IpcChannels.ProtectionRemove, async (path: string): Promise<Result<ProtectedItemView>> =>
    wrap(() => { const item = del.registry.remove(String(path)); log.security('protected item removed', { path: item.path }); return item }))
  handleInvoke(IpcChannels.TrashList, async (): Promise<Result<TrashItemView[]>> => wrap(() => del.listTrash()))
  handleInvoke(IpcChannels.TrashRestore, async (id: string): Promise<Result<TrashItemView>> =>
    wrap(() => { const e = del.restore(String(id)); log.security('restored from the Cosmic trash', { path: e.originalPath }); return { ...e, purgeAfter: '' } }))
  handleInvoke(IpcChannels.TrashPurge, async (ids: string[]): Promise<Result<TrashItemView[]>> =>
    wrap(() => { const gone = del.purge(Array.isArray(ids) ? ids.map(String) : []); log.security('purged from the Cosmic trash', { count: gone.length }); return gone.map((e) => ({ ...e, purgeAfter: '' })) }))
}
