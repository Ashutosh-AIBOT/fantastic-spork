import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { IpcChannels } from '../../shared/ipc-contract'
import { getAppVaultService, getGitHubToken, GitHubBackend, type Fetch } from '../data-vault'
import { handleInvoke } from '../ipc/handle'
import { appKnowledge } from '../knowledge'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { workPath } from '../work-folder'
import { ArchiveService } from './service'

export { ArchiveService, type ArchiveCandidate, type ArchivePack, type ArchiveDeps } from './service'
export { sealPack, openPack, bucketFor, BUCKETS } from './pack'

export interface ArchiveSettings { account: string; repo: string; keepDays: number; /** Upload to a public repo too (encrypted packs only). Off by default. */ allowPublic: boolean }
const DEFAULTS: ArchiveSettings = { account: 'yamiclaws', repo: 'yamiclaws/cosmic-archive-1', keepDays: 365, allowPublic: false }

/** GitHub says whether a repo is private; anything else (public, missing, no access) is "not private". */
export async function repoIsPrivate(fetchFn: Fetch, repo: string, token: string): Promise<boolean> {
  const r = await fetchFn(`https://api.github.com/repos/${repo}`, { headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json' } })
  if (!r.ok) return false
  return ((await r.json()) as { private?: unknown }).private === true
}

let svc: ArchiveService | null = null

/** Settings → Archive IPC (plan v4 §U). Every step is your click; removal needs a verified upload first. */
export function registerArchiveIpc(userData: string): void {
  const file = join(userData, 'archive.json')
  const settings = (): ArchiveSettings => { try { return { ...DEFAULTS, ...(existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Partial<ArchiveSettings>) : {}) } } catch { return DEFAULTS } }
  const service = (): ArchiveService => {
    if (svc) return svc
    const k = appKnowledge(); if (!k) throw new Error('The knowledge store is not ready yet.')
    const vault = getAppVaultService(); if (!vault) throw new Error('Set up the data vault first (Settings → Data vault): its key encrypts the archive.')
    svc = new ArchiveService({
      db: k.store.db,
      keys: () => vault.archiveAccess().keys,
      stagingDir: workPath(userData, '50-archive-staging'),
      allowPublic: () => settings().allowPublic === true,
      backend: async () => {
        const s = settings(); const { fetch } = vault.archiveAccess()
        const token = (): Promise<string> => getGitHubToken(s.account)
        const gh = new GitHubBackend(s.repo, token, fetch)
        return Object.assign(gh, { repo: s.repo, isPrivate: async () => repoIsPrivate(fetch, s.repo, await token()) })
      }
    })
    return svc
  }
  const ok = <T,>(value: T): { ok: true; value: T } => ({ ok: true, value })
  const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })
  const run = <T,>(f: () => T | Promise<T>) => async () => { try { return ok(await f()) } catch (e) { return fail(e) } }
  handleInvoke(IpcChannels.ArchiveView, async () => run(() => { const s = settings(); const a = service(); return { settings: s, candidates: a.candidates(Date.now() - s.keepDays * 86_400_000), packs: a.packs() } })())
  handleInvoke(IpcChannels.ArchiveSettings, async (q: Partial<ArchiveSettings>) => run(() => {
    const cur = settings()
    const next: ArchiveSettings = { account: /^[\w.-]{1,64}$/.test(String(q?.account ?? '')) ? String(q!.account) : cur.account, repo: /^[\w.-]{1,100}\/[\w.-]{1,100}$/.test(String(q?.repo ?? '')) ? String(q!.repo) : cur.repo, keepDays: Math.max(30, Math.min(3650, Math.round(Number(q?.keepDays ?? cur.keepDays)) || cur.keepDays)), allowPublic: typeof q?.allowPublic === 'boolean' ? q.allowPublic : cur.allowPublic }
    atomicWriteFileSync(file, JSON.stringify(next, null, 2), { mode: 0o600 }); return next
  })())
  handleInvoke(IpcChannels.ArchiveBuild, async (q: { source?: string; month?: string }) => run(() => service().build(String(q?.source ?? ''), String(q?.month ?? '')))())
  handleInvoke(IpcChannels.ArchiveUpload, async (q: { id?: string }) => run(() => service().upload(String(q?.id ?? '')))())
  handleInvoke(IpcChannels.ArchiveRemoveLocal, async (q: { id?: string }) => run(() => service().removeLocal(String(q?.id ?? '')))())
  handleInvoke(IpcChannels.ArchiveRestore, async (q: { id?: string }) => run(() => service().restore(String(q?.id ?? '')))())
}
