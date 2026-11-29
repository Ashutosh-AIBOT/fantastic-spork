import { DatabaseSync } from 'node:sqlite'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { handleInvoke } from '../ipc/handle'
import { IpcChannels } from '../../shared/ipc-contract'
import { getAppVaultService, getGitHubToken } from '../data-vault'
import { sealPack } from '../archive'
import { GitHubFiles, type FetchFn } from './files-backend'
import { SyncService, type HistoryDay, type HistoryItem } from './service'
import { familyOf } from '../../shared/scraper-control'
import { judgeJob } from '../../shared/job-filter'
import { gateItem, interestOf } from '../../shared/desk'
import { isDay } from '../../shared/report-centre'
import { PRIVATE_REPOS, REPO_KEYS, type RepoKey, type SyncView } from '../../shared/github-sync'
import type { WorkEvent } from '../../shared/report-centre'

export { SyncService } from './service'
export { GitHubFiles } from './files-backend'
let svc: SyncService | null = null
export const githubSync = (): SyncService | null => svc
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })

/** The scrapers' day files (`history/<site>/<day>.json`), read-only. */
export function readHistory(userData: string, kindOf: (id: string) => 'job' | 'source' | undefined): HistoryDay[] {
  const file = join(userData, 'website-scrapers.db'); if (!existsSync(file)) return []
  const db = new DatabaseSync(file, { readOnly: true }); const out: HistoryDay[] = []
  try {
    for (const r of db.prepare("SELECT key, value FROM kv WHERE key LIKE 'history/%'").all() as Array<{ key: string; value: string }>) {
      const m = /^history\/([^/]+)\/(\d{4}-\d{2}-\d{2})\.json$/.exec(r.key); if (!m || !isDay(m[2])) continue
      let arr: Array<Record<string, unknown>> = []; try { arr = JSON.parse(r.value) as Array<Record<string, unknown>> } catch { continue }
      if (!Array.isArray(arr)) continue
      const items: HistoryItem[] = arr.flatMap((x) => { const title = typeof x.title === 'string' ? x.title : ''; const url = typeof x.url === 'string' ? x.url : ''; if (!title || !url) return []; const seen = typeof x.fetchedAt === 'string' ? Date.parse(x.fetchedAt) : NaN; const pub = typeof x.publishedAt === 'string' ? Date.parse(x.publishedAt) : NaN
        return [{ site: m[1]!, title, snippet: typeof x.snippet === 'string' ? x.snippet : '', url, ...(Number.isFinite(pub) ? { publishedAt: pub } : {}), seenAt: Number.isFinite(seen) ? seen : 0, ...(typeof x.company === 'string' ? { company: x.company } : {}), ...(typeof x.location === 'string' ? { location: x.location } : {}), ...(x.remote === true ? { remote: true } : {}), ...(typeof x.experience === 'string' ? { experience: x.experience } : {}) } as HistoryItem] })
      out.push({ key: r.key, site: m[1]!, day: m[2]!, family: familyOf(m[1]!, kindOf(m[1]!)), bytes: r.value.length, items })
    }
  } finally { db.close() }
  return out
}

export interface SyncWiring { userData: string; kindOf: (id: string) => 'job' | 'source' | undefined; ownerJobs: () => import('../../shared/scraper-control').JobPrefs; ownerBrief: () => Promise<string>; privateDay: (day: string) => unknown[] | null; researchDay?: (day: string) => unknown[] | null; important: () => Array<{ day: string; rec: import('../../shared/github-sync').PublicRecord & { kind: string; reason: string } }>; record?: (e: { kind: 'cleanup'; title: string; detail?: string; status: 'done' | 'missed' | 'info'; source: string }) => void; guard?: () => { ok: boolean } }

/** The sync as the page and the MCP show it: settings, what was pushed, what waits in the outbox, the latest reports. */
export function syncViewOf(s: SyncService, dir = join(homedir(), '.cosmic', 'github-sync')): SyncView {
  const l = s.ledger(); let outbox = 0
  try { outbox = (readdirSync(join(dir, 'outbox'), { recursive: true }) as string[]).filter((f) => /\.(jsonl|pack)$/.test(String(f))).length } catch { outbox = 0 }
  return { settings: s.settings(), pushedFiles: Object.keys(l).length, pushedBytes: Object.values(l).reduce((n, e) => n + e.bytes, 0), outbox, reports: s.reports().slice(0, 14) }
}

export function registerGithubSync(w: SyncWiring, dir = join(homedir(), '.cosmic', 'github-sync')): SyncService {
  let interest: string[] = []; void w.ownerBrief().then((b) => { interest = interestOf(b, w.ownerJobs().roles) }).catch(() => undefined)
  const fetchFn = globalThis.fetch as unknown as FetchFn
  svc = new SyncService({
    dir, history: () => readHistory(w.userData, w.kindOf),
    related: (i, family) => (family === 'jobs' ? judgeJob({ title: i.title, snippet: i.snippet ?? '', org: String((i as { company?: string }).company ?? ''), location: String((i as { location?: string }).location ?? ''), remote: (i as { remote?: boolean }).remote === true, experience: (i as { experience?: string }).experience }, w.ownerJobs()).keep : gateItem(i, interest).keep),
    important: w.important, privateDay: w.privateDay, researchDay: w.researchDay,
    seal: (id, records) => { const v = getAppVaultService(); if (!v) throw new Error('Set up the data vault first (Settings → Data vault): its key encrypts the private logs.'); return sealPack(v.archiveAccess().keys, id, records).sealed },
    backend: async (_repo, name) => { try { const [account] = name.split('/'); await getGitHubToken(account!); return new GitHubFiles(name, () => getGitHubToken(account!), fetchFn) } catch { return null } },
    removeHistory: (keys) => { const f = join(w.userData, 'website-scrapers.db'); if (!existsSync(f) || !keys.length) return 0; const db = new DatabaseSync(f); let n = 0; try { db.exec('BEGIN'); const del = db.prepare('DELETE FROM kv WHERE key = ? AND key LIKE ?'); for (const k of keys) n += Number(del.run(k, 'history/%').changes); db.exec('COMMIT') } catch (e) { try { db.exec('ROLLBACK') } catch { /* closed */ } throw e } finally { db.close() } return n },
    record: w.record
  })
  const s = svc
  handleInvoke(IpcChannels.GithubSyncState, async () => { try { return { ok: true as const, value: syncViewOf(s, dir) } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.GithubSyncSet, async (p: Record<string, unknown>) => { try { return { ok: true as const, value: s.setSettings(p) } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.GithubSyncRun, async () => { try { return { ok: true as const, value: await s.run() } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.GithubSyncCreateRepo, async (repo: RepoKey) => {
    try {
      const st = s.settings(); if (!REPO_KEYS.includes(repo)) throw new Error('Unknown repo.')
      const account = st.accounts[repo]; const token = await getGitHubToken(account)
      const r = await fetchFn('https://api.github.com/user/repos', { method: 'POST', headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'content-type': 'application/json' }, body: JSON.stringify({ name: st.repos[repo], private: PRIVATE_REPOS.includes(repo), description: 'Cosmic daily data', auto_init: false }) })
      if (r.status === 422) return { ok: true as const, value: { repo: `${account}/${st.repos[repo]}`, created: false } } // it already exists
      if (!r.ok) throw new Error(`GitHub refused to create the repo (${r.status}).`)
      return { ok: true as const, value: { repo: `${account}/${st.repos[repo]}`, created: true } }
    } catch (e) { return fail(e) }
  })
  const first = setTimeout(() => void s.tick().catch(() => undefined), 120_000); first.unref()
  const every = setInterval(() => { if (w.guard?.().ok !== false) void s.tick().catch(() => undefined) }, 15 * 60_000); every.unref()
  return s
}
export type { WorkEvent }
