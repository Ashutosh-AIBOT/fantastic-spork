import { mergeJobs, scoreJob, type IndexedJob, type JobItem, type MatchProfile } from '../../shared-jobportal'
import type { NaukriApplyEntry, NaukriProgress, NaukriRunLog, NaukriSettings, NaukriState } from '../../../../../shared/ipc-contract'
import { applyCounts, jobView, statsOf } from './views'
import { DEFAULT_SEARCHES, DEFAULT_SETTINGS, cleanSettings, pageUrl } from './settings'
import type { PoliteHttp } from '../../../../tester-website-scrapers/shared-website-scraper'

export interface NaukriDeps {
  http: PoliteHttp
  /** Reads and writes one JSON text file in the app data folder (null when missing). */
  io: { read: (key: string) => Promise<string | null>; write: (key: string, text: string) => Promise<void> }
  /** The page parser (the Naukri site folder's). */
  parse: (html: string, siteId: string, sourceId: string, now: () => number) => JobItem[]
  now?: () => number
  log?: (message: string, meta?: Record<string, unknown>) => void
  /** Tells the screens something changed (run started, moved on, ended; settings saved). */
  onChange?: () => void
}

interface Stored { v?: number; settings: NaukriSettings; jobs: IndexedJob[]; runs: NaukriRunLog[]; applied?: Record<string, string>; scrapedTotal?: number; applyLog?: NaukriApplyEntry[] }
interface ProfileFile { match: MatchProfile; searches?: string[] }

const STATE = 'naukri/state.json'
const PROFILE = 'job-profile.json'
const MAX_RUNS = 100

/** The Naukri suite's brain: settings, saved jobs, run log, one run at a time, and a scheduler step. No Electron here. */
export function createNaukriService(d: NaukriDeps) {
  const now = d.now ?? Date.now
  let running = false
  let progress: NaukriProgress | null = null
  const changed = (): void => d.onChange?.()
  let stored: Stored | null = null
  const load = async (): Promise<Stored> => {
    if (stored) return stored
    try { stored = JSON.parse((await d.io.read(STATE)) ?? '') as Stored } catch { stored = null }
    const old = stored
    // State saved before version 1 had the schedule off by default; it is on by default now.
    stored = { v: 1, settings: { ...DEFAULT_SETTINGS, ...(old?.settings ?? {}), ...(old && !old.v ? { enabled: true } : {}) }, jobs: old?.jobs ?? [], runs: old?.runs ?? [], applied: old?.applied ?? {}, scrapedTotal: old?.scrapedTotal ?? (old?.runs ?? []).reduce((n, r) => n + r.fresh, 0) }
    return stored
  }
  const save = async (s: Stored): Promise<void> => { stored = s; await d.io.write(STATE, JSON.stringify(s)) }
  const profile = async (): Promise<ProfileFile | null> => { try { return JSON.parse((await d.io.read(PROFILE)) ?? '') as ProfileFile } catch { return null } }

  const nextRunAt = (s: Stored): string | null => (s.settings.enabled ? new Date((s.runs[0] ? Date.parse(s.runs[0].at) + s.settings.everyMinutes * 60_000 : now())).toISOString() : null)

  return {
    async state(): Promise<NaukriState> {
      const s = await load(); const p = await profile()
      return { settings: s.settings, jobs: s.jobs.filter((j) => !j.closed).map((j) => jobView(j, p?.match ?? null, s.applied ?? {})).filter((j) => !p?.match || j.score >= s.settings.minFit), runs: s.runs, stats: statsOf(s.runs, s.applied ?? {}, s.scrapedTotal ?? 0, now()), applyLog: (s.applyLog ?? []).slice(0, 30), running, progress, nextRunAt: nextRunAt(s), profileReady: Boolean(p?.match) }
    },
    async saveSettings(patch: Partial<NaukriSettings>): Promise<NaukriSettings> {
      const s = await load(); const settings = cleanSettings(patch, s.settings)
      await save({ ...s, settings }); changed(); return settings
    },
    /** One run over every search word, slowly, one page at a time. Stops at a bot check and says so in the log. */
    async run(trigger: 'manual' | 'schedule' = 'manual'): Promise<NaukriRunLog | null> {
      if (running) return null
      running = true
      const started = now()
      changed()
      try {
        const s = await load(); const p = await profile()
        const searches = s.settings.searches.length ? s.settings.searches : p?.searches ?? DEFAULT_SEARCHES
        const found = new Map<string, JobItem>()
        const total = searches.length * s.settings.pagesPerSearch
        let blocked: string | null = null
        for (const slug of searches) {
          for (let page = 1; page <= s.settings.pagesPerSearch && !blocked; page += 1) {
            progress = { done: searches.indexOf(slug) * s.settings.pagesPerSearch + page - 1, total, label: `Reading "${slug}" page ${page}` }
            changed()
            const res = await d.http.get(pageUrl(slug, page, p?.match.experienceYears ?? 1), { timeoutMs: 45000 })
            if (res.status === 403 || res.status === 429) { blocked = `Naukri showed a check on "${slug}" page ${page}; the run stopped`; break }
            d.parse(res.body, 'naukri', 'naukri', now).forEach((j) => { if (!p?.match || scoreJob(j, p.match).score >= s.settings.minFit) found.set(j.hash, j) })
            d.log?.('naukri page', { slug, page, total: found.size })
          }
          if (blocked) break
        }
        const known = new Set(s.jobs.map((j) => j.key))
        const at = new Date(now()).toISOString()
        const jobs = mergeJobs(s.jobs, [...found.values()], 'naukri', at).slice(0, s.settings.keep)
        const fresh = jobs.filter((j) => !known.has(j.key))
        const log: NaukriRunLog = { at, trigger, durationMs: now() - started, searches, scanned: found.size, fresh: fresh.length, blocked, newTitles: fresh.slice(0, 30).map((j) => `${j.title} · ${j.company}`) }
        await save({ ...s, jobs, runs: [log, ...s.runs].slice(0, MAX_RUNS), scrapedTotal: (s.scrapedTotal ?? 0) + fresh.length })
        return log
      } finally { running = false; progress = null; changed() }
    },
    /** The person applied to a job (or takes it back). Stored by job key. */
    async markApplied(key: string, applied: boolean): Promise<void> {
      const s = await load(); const map = { ...(s.applied ?? {}) }
      if (applied) map[key] = new Date(now()).toISOString(); else delete map[key]
      await save({ ...s, applied: map }); changed()
    },
    /** A saved job by key. */
    async job(key: string): Promise<IndexedJob | undefined> { return (await load()).jobs.find((j) => j.key === key) },
    /** What the app may still do: applications sent today and in the last hour, and whether this job was already applied to. */
    async applyRoom(key: string): Promise<{ today: number; lastHour: number; alreadyApplied: boolean; settings: NaukriSettings }> {
      const s = await load(); return { ...applyCounts(s.applyLog ?? [], now()), alreadyApplied: Boolean(s.applied?.[key]), settings: s.settings }
    },
    /** One apply attempt into the log; a sent application also counts as applied. */
    async recordApply(e: Omit<NaukriApplyEntry, 'at'>): Promise<void> {
      const s = await load(); const at = new Date(now()).toISOString()
      await save({ ...s, applyLog: [{ at, ...e }, ...(s.applyLog ?? [])].slice(0, 200), applied: e.state === 'applied' ? { ...(s.applied ?? {}), [e.key]: at } : s.applied }); changed()
    },
    /** Called every minute: runs when the schedule is on and the interval has passed since the last run. */
    async tick(): Promise<boolean> {
      const s = await load()
      if (!s.settings.enabled || running) return false
      const due = nextRunAt(s)
      if (!due || Date.parse(due) > now()) return false
      void this.run('schedule'); return true
    }
  }
}
export type NaukriService = ReturnType<typeof createNaukriService>
