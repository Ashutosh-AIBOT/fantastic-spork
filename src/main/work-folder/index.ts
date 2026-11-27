import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { IpcChannels } from '../../shared/ipc-contract'
import type { WorkFolderView } from '../../shared/ai-pool'
import { handleInvoke } from '../ipc/handle'
import { ensureWorkFolders, setWorkRoot, WORK_DIRS, workRoot } from './layout'

export { WORK_DIRS, workRoot, workPath, setWorkRoot, ensureWorkFolders, writeTag, tagFileOf, defaultWorkRoot, type WorkDir, type CosmicTag } from './layout'

export function workFolderView(userData: string): WorkFolderView {
  const root = workRoot(userData)
  return { root, exists: existsSync(root), dirs: WORK_DIRS.map(([dir, about]) => ({ dir, about, exists: existsSync(join(root, dir)) })) }
}

const ok = <T,>(value: T): { ok: true; value: T } => ({ ok: true, value })
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })

/** Settings → Work folder IPC: see it, change its place, create the folders (on your click, never on its own). */
export function registerWorkFolderIpc(userData: string): void {
  handleInvoke(IpcChannels.WorkFolderGet, async () => { try { return ok(workFolderView(userData)) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.WorkFolderSet, async (q: { root?: string }) => { try { setWorkRoot(userData, String(q?.root ?? '')); return ok(workFolderView(userData)) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.WorkFolderCreate, async () => { try { ensureWorkFolders(workRoot(userData)); return ok(workFolderView(userData)) } catch (e) { return fail(e) } })
}
