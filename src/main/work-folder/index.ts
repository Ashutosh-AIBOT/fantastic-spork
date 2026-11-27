import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { IpcChannels } from '../../shared/ipc-contract'
import type { WorkFolderView } from '../../shared/ai-pool'
import { handleInvoke } from '../ipc/handle'
import { homedir } from 'node:os'
import { ensureWorkFolders, setWorkRoot, WORK_DIRS, workRoot } from './layout'
import { Quarantine, TOPICS, type ScanVerdict, type Topic } from './quarantine'
import { desktopReports, moveReports } from './tidy'
import { scanFolder } from './scan'

export { Quarantine, parseGitHubUrl, TOPICS, type Topic, type ScanVerdict } from './quarantine'
export { desktopReports, moveReports, exportSummary, exportCollected } from './tidy'
export { WORK_DIRS, workRoot, workPath, setWorkRoot, ensureWorkFolders, writeTag, tagFileOf, defaultWorkRoot, type WorkDir, type CosmicTag } from './layout'

export function workFolderView(userData: string): WorkFolderView {
  const root = workRoot(userData)
  return { root, exists: existsSync(root), dirs: WORK_DIRS.map(([dir, about]) => ({ dir, about, exists: existsSync(join(root, dir)) })) }
}

const ok = <T,>(value: T): { ok: true; value: T } => ({ ok: true, value })
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })

/** Settings → Work folder IPC: see it, change its place, create the folders (on your click, never on its own), move the Desktop scan reports (W-3), get open-source repos through the quarantine (W-2). */
export function registerWorkFolderIpc(userData: string, scan?: (dir: string) => Promise<ScanVerdict>): void {
  const desktop = join(homedir(), 'Desktop')
  const q = (): Quarantine => new Quarantine({ root: workRoot(userData), scan: scan ?? scanFolder })
  handleInvoke(IpcChannels.WorkFolderTidyList, async () => { try { return ok(desktopReports(desktop)) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.WorkFolderTidyMove, async (r: { names?: string[] }) => { try { ensureWorkFolders(workRoot(userData)); return ok(moveReports(desktop, workRoot(userData), Array.isArray(r?.names) ? r.names.map(String) : [])) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.OpenSourceList, async () => { try { return ok(q().list()) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.OpenSourceFetch, async (r: { url?: string; why?: string }) => { try { return ok(await q().fetch(String(r?.url ?? ''), String(r?.why ?? ''))) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.OpenSourceRelease, async (r: { name?: string; topic?: string }) => { try { if (!TOPICS.includes(r?.topic as Topic)) throw new Error('Unknown topic.'); return ok(q().release(String(r?.name ?? ''), r!.topic as Topic)) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.WorkFolderGet, async () => { try { return ok(workFolderView(userData)) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.WorkFolderSet, async (q: { root?: string }) => { try { setWorkRoot(userData, String(q?.root ?? '')); return ok(workFolderView(userData)) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.WorkFolderCreate, async () => { try { ensureWorkFolders(workRoot(userData)); return ok(workFolderView(userData)) } catch (e) { return fail(e) } })
}
