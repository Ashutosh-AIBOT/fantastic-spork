import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { redactSecrets } from '../../shared/secrets'
import { DEFAULT_SYNC, PRIVATE_REPOS, REPO_KEYS, dayPath, partDue, removable, reportLine, toPublicRecord, type Ledger, type PublicRecord, type RepoKey, type SyncReport, type SyncSettings } from '../../shared/github-sync'
import { isDay, localDay } from '../../shared/report-centre'
import type { FileToPush } from './files-backend'

export interface HistoryItem { site: string; title: string; snippet?: string; url: string; publishedAt?: number; seenAt: number }
export interface HistoryDay { key: string; site: string; day: string; family: 'jobs' | 'leads' | 'news' | 'companies' | 'events'; bytes: number; items: HistoryItem[] }
export interface PushBackend { putFiles(files: readonly FileToPush[], message: string): Promise<unknown>; verify(path: string, content: Buffer): Promise<boolean>; isPrivate(): Promise<boolean | null> }
export interface SyncDeps {
  dir: string
  history: () => HistoryDay[]
  /** Does this item touch the owner's goals (jobs: their choices; others: the importance gate)? */
  related: (i: HistoryItem, family: HistoryDay['family']) => boolean
  /** Important and critical desk items, as plain records with the day they were kept. */
  important: () => Array<{ day: string; rec: PublicRecord & { kind: string; reason: string } }>
  /** Everything of one day that is private (activity, journal, analysis): sealed on the laptop before it leaves. null = nothing that day. */
  privateDay: (day: string) => unknown[] | null
  /** Finished research jobs of one day (question, mode, answer): for the research repo. null = none. */
  researchDay?: (day: string) => unknown[] | null
  seal: (day: string, records: unknown[]) => Buffer
  backend: (repo: RepoKey, repoName: string) => Promise<PushBackend | null>
  removeHistory: (keys: string[]) => number
  record?: (e: { kind: 'cleanup'; title: string; detail?: string; status: 'done' | 'missed' | 'info'; source: string }) => void
  now?: () => number
}
const PRIVATE_DAYS = 14
/** Plain files are public (or at least readable on GitHub): anything shaped like a key, token or password in scraped text is masked first, and counted. */
let masked = 0
const jsonl = (rows: readonly unknown[]): Buffer => { const r = redactSecrets(rows.map((x) => JSON.stringify(x)).join('\n') + '\n'); masked += r.count; return Buffer.from(r.text) }

/**
 * The daily GitHub sync. It builds one file per kind per day, writes each to a local outbox first, pushes only to repos the owner approved,
 * reads each file back to check it, and only then lets the local raw data of that day go. With no token, no approved repo or no network, files stay in the outbox and nothing local is removed.
 */
export class SyncService {
  constructor(private readonly d: SyncDeps) {}
  private now = (): number => (this.d.now ?? Date.now)()
  private f = (n: string): string => join(this.d.dir, n)
  settings(): SyncSettings { try { const s = JSON.parse(readFileSync(this.f('settings.json'), 'utf8')) as Partial<SyncSettings>; return { ...DEFAULT_SYNC, ...s, accounts: { ...DEFAULT_SYNC.accounts, ...s.accounts }, repos: { ...DEFAULT_SYNC.repos, ...s.repos }, approved: { ...DEFAULT_SYNC.approved, ...s.approved }, mode: { ...DEFAULT_SYNC.mode, ...s.mode } } } catch { return { ...DEFAULT_SYNC } } }
  setSettings(p: Partial<Omit<SyncSettings, 'accounts' | 'repos' | 'approved' | 'mode'>> & { accounts?: Partial<Record<RepoKey, string>>; repos?: Partial<Record<RepoKey, string>>; approved?: Partial<Record<RepoKey, boolean>>; mode?: Partial<SyncSettings['mode']> }): SyncSettings {
    const s = this.settings(); const time = (v: unknown, d: string): string => (typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : d)
    const repo = (v: unknown, d: string): string => (typeof v === 'string' && /^[\w.-]{1,100}$/.test(v) ? v : d)
    const pick = <T extends string>(v: unknown, ok: readonly T[], d: T): T => ok.find((x) => x === v) ?? d
    const next: SyncSettings = { enabled: typeof p.enabled === 'boolean' ? p.enabled : s.enabled,
      accounts: Object.fromEntries(REPO_KEYS.map((k) => [k, typeof p.accounts?.[k] === 'string' && /^[\w.-]{1,64}$/.test(p.accounts[k]!) ? p.accounts[k]! : s.accounts[k]])) as Record<RepoKey, string>,
      repos: Object.fromEntries(REPO_KEYS.map((k) => [k, repo(p.repos?.[k], s.repos[k])])) as Record<RepoKey, string>,
      approved: Object.fromEntries(REPO_KEYS.map((k) => [k, p.approved?.[k] ?? s.approved[k]])) as Record<RepoKey, boolean>,
      mode: { news: pick(p.mode?.news, ['plain', 'encrypted', 'off'], s.mode.news), jobs: pick(p.mode?.jobs, ['plain', 'encrypted', 'off'], s.mode.jobs), logs: pick(p.mode?.logs, ['encrypted', 'plain', 'off'], s.mode.logs), research: pick(p.mode?.research, ['encrypted', 'plain', 'off'], s.mode.research) },
      pushTime: time(p.pushTime, s.pushTime), cleanScraperHistory: typeof p.cleanScraperHistory === 'boolean' ? p.cleanScraperHistory : s.cleanScraperHistory }
    mkdirSync(this.d.dir, { recursive: true, mode: 0o700 }); atomicWriteFileSync(this.f('settings.json'), JSON.stringify(next, null, 2), { mode: 0o600 }); return next
  }
  ledger(): Ledger { try { return JSON.parse(readFileSync(this.f('ledger.json'), 'utf8')) as Ledger } catch { return {} } }
  reports(): SyncReport[] { try { return JSON.parse(readFileSync(this.f('reports.json'), 'utf8')) as SyncReport[] } catch { return [] } }

  /** Builds every file that is due today (nothing for the current day: a day is never pushed while it is still being written). */
  plan(now = this.now()): { files: Array<{ repo: RepoKey; path: string; content: Buffer; sealed: boolean }>; days: Array<{ key: string; day: string; paths: string[] }> } {
    const s = this.settings(); const today = localDay(now); const files: Array<{ repo: RepoKey; path: string; content: Buffer; sealed: boolean }> = []
    const groups = new Map<string, { repo: RepoKey; group: string; day: string; part: 'related' | 'other'; rows: Map<string, PublicRecord>; sealed: boolean }>()
    const days: Array<{ key: string; day: string; paths: string[] }> = []
    for (const h of this.d.history()) {
      if (!isDay(h.day) || h.day >= today) continue
      const jobsLike = h.family === 'jobs' || h.family === 'leads'; const mode = jobsLike ? s.mode.jobs : s.mode.news; if (mode === 'off') continue
      const paths = new Set<string>()
      for (const it of h.items) {
        const related = this.d.related(it, h.family); const part = related ? 'related' : 'other'; const group = jobsLike ? h.family : 'news'
        const k = `${group}|${h.day}|${part}`; let g = groups.get(k); if (!g) { g = { repo: jobsLike ? 'jobs' : 'public', group, day: h.day, part, rows: new Map(), sealed: mode === 'encrypted' }; groups.set(k, g) }
        g.rows.set(it.url, toPublicRecord({ ...it, site: h.site })); paths.add(dayPath(group, h.day, part, g.sealed ? 'pack' : 'jsonl'))
      }
      days.push({ key: h.key, day: h.day, paths: [...paths] })
    }
    for (const g of groups.values()) {
      if (!partDue(g.day, g.part === 'related', now)) continue
      const rows = [...g.rows.values()]; files.push({ repo: g.repo, path: dayPath(g.group, g.day, g.part, g.sealed ? 'pack' : 'jsonl'), content: g.sealed ? this.d.seal(`${g.group}-${g.day}-${g.part}`, rows) : jsonl(rows), sealed: g.sealed })
    }
    const imp = new Map<string, Array<PublicRecord & { kind: string; reason: string }>>(); for (const i of this.d.important()) if (i.day < today) imp.set(i.day, [...(imp.get(i.day) ?? []), i.rec])
    for (const [day, rows] of imp) if (s.mode.news !== 'off') files.push({ repo: 'public', path: dayPath('important', day, 'all', s.mode.news === 'encrypted' ? 'pack' : 'jsonl'), content: s.mode.news === 'encrypted' ? this.d.seal(`important-${day}`, rows) : jsonl(rows), sealed: s.mode.news === 'encrypted' })
    if (s.mode.logs !== 'off') for (let i = 1; i <= PRIVATE_DAYS; i++) {
      const day = localDay(now - i * 86_400_000); const recs = this.d.privateDay(day); if (!recs?.length) continue
      files.push({ repo: 'private', path: dayPath('logs', day, 'all', s.mode.logs === 'plain' ? 'jsonl' : 'pack'), content: s.mode.logs === 'plain' ? jsonl(recs) : this.d.seal(`logs-${day}`, recs), sealed: s.mode.logs !== 'plain' })
    }
    if (s.mode.research !== 'off' && this.d.researchDay) for (let i = 1; i <= PRIVATE_DAYS; i++) {
      const day = localDay(now - i * 86_400_000); const recs = this.d.researchDay(day); if (!recs?.length) continue
      files.push({ repo: 'research', path: dayPath('research', day, 'all', s.mode.research === 'plain' ? 'jsonl' : 'pack'), content: s.mode.research === 'plain' ? jsonl(recs) : this.d.seal(`research-${day}`, recs), sealed: s.mode.research !== 'plain' })
    }
    return { files, days }
  }

  /** One daily run: plan, outbox, push the approved repos, verify, clean what was verified, write the report. */
  async run(now = this.now()): Promise<SyncReport> {
    const s = this.settings(); const day = localDay(now); const rep: SyncReport = { day, at: now, pushed: [], waiting: [], removed: 0, freedBytes: 0, errors: [], note: '' }
    if (!s.enabled) { rep.note = 'GitHub sync is off.'; return this.finish(rep) }
    let plan: ReturnType<SyncService['plan']>; masked = 0
    try { plan = this.plan(now) } catch (e) { rep.errors.push(e instanceof Error ? e.message : String(e)); rep.note = 'Nothing could be prepared.'; return this.finish(rep) }
    const { files, days } = plan; const ledger = this.ledger(); const hidden = masked; masked = 0
    const todo = files.filter((f) => !ledger[f.path]?.verified)
    for (const f of todo) { const p = join(this.f('outbox'), f.repo, f.path); atomicWriteFileSync(p, f.content, { mode: 0o600 }) }
    for (const repo of REPO_KEYS) {
      const mine = todo.filter((f) => f.repo === repo); if (!mine.length) continue
      if (!s.approved[repo]) { rep.waiting.push(...mine.map((f) => ({ repo, path: f.path, why: `Repo "${s.accounts[repo]}/${s.repos[repo]}" is not approved yet (Scraper Controller → GitHub & cleaning).` }))); continue }
      try {
        const b = await this.d.backend(repo, `${s.accounts[repo]}/${s.repos[repo]}`)
        if (!b) { rep.waiting.push(...mine.map((f) => ({ repo, path: f.path, why: 'No GitHub sign-in found (run: gh auth login) or the repo does not exist yet.' }))); continue }
        if (PRIVATE_REPOS.includes(repo) && (await b.isPrivate()) !== true) { rep.errors.push(`${s.accounts[repo]}/${s.repos[repo]} is not a private repo: nothing was pushed to it.`); rep.waiting.push(...mine.map((f) => ({ repo, path: f.path, why: 'The repo is not private.' }))); continue }
        await b.putFiles(mine.map((f) => ({ path: f.path, content: f.content })), `${day} daily data (${mine.length} files)`)
        for (const f of mine) { const ok = await b.verify(f.path, f.content); if (ok) { ledger[f.path] = { repo, bytes: f.content.length, sha: '', at: now, verified: true }; rep.pushed.push({ repo, path: f.path, bytes: f.content.length }); rmSync(join(this.f('outbox'), repo, f.path), { force: true }) } else rep.errors.push(`Could not verify ${f.path} on GitHub; kept locally.`) }
      } catch (e) { rep.errors.push(`${repo}: ${e instanceof Error ? e.message : String(e)}`.slice(0, 200)); rep.waiting.push(...mine.map((f) => ({ repo, path: f.path, why: 'The push failed; it will be tried again.' }))) }
    }
    mkdirSync(this.d.dir, { recursive: true, mode: 0o700 }); atomicWriteFileSync(this.f('ledger.json'), JSON.stringify(ledger), { mode: 0o600 })
    if (s.cleanScraperHistory) { const keys = removable(days, ledger, now); if (keys.length) { rep.removed = this.d.removeHistory(keys); rep.freedBytes = this.d.history().filter((h) => keys.includes(h.key)).reduce((n, h) => n + h.bytes, 0) } }
    rep.note = (rep.pushed.length || rep.removed ? 'Pushed and cleaned.' : rep.waiting.length ? 'Files are ready in the outbox and wait for a repo, a sign-in or your approval.' : 'Nothing was due today.') + (hidden ? ` ${hidden} secret-like strings were masked before pushing.` : '')
    return this.finish(rep)
  }
  private finish(r: SyncReport): SyncReport {
    const all = [r, ...this.reports().filter((x) => x.day !== r.day)].slice(0, 60)
    mkdirSync(this.d.dir, { recursive: true, mode: 0o700 }); atomicWriteFileSync(this.f('reports.json'), JSON.stringify(all), { mode: 0o600 })
    this.d.record?.({ kind: 'cleanup', title: reportLine(r), detail: r.errors[0] ?? r.note, status: r.errors.length ? 'missed' : 'done', source: 'github-sync' }); return r
  }

  /** Every few minutes: after the push time, run once for the day (a laptop that was off catches up). */
  async tick(): Promise<SyncReport | null> {
    const s = this.settings(); if (!s.enabled) return null
    const d = new Date(this.now()); const cur = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
    if (cur < s.pushTime || this.reports().some((r) => r.day === localDay(this.now()) && r.note !== '')) return null
    return this.run()
  }
}
export { existsSync }
