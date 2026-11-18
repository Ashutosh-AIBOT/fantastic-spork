import { mergeJobs, scoreJob, type IndexedJob, type JobItem, type MatchProfile } from '../../suites-collection/jobportals-scrapper/shared-jobportal'
import type { NaukriJobView, NaukriProgress, NaukriRunLog, NaukriSettings, NaukriState } from '../../shared/ipc-contract'
import type { PoliteHttp } from '../../suites-collection/website-scrapers/shared-website-scraper'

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

interface Stored { v?: number; settings: NaukriSettings; jobs: IndexedJob[]; runs: NaukriRunLog[] }
interface ProfileFile { match: MatchProfile; searches?: string[] }

const STATE = 'naukri/state.json'
const PROFILE = 'job-profile.json'
const MAX_RUNS = 100
export const DEFAULT_SEARCHES = ['python-developer', 'data-scientist', 'machine-learning-engineer', 'generative-ai-engineer', 'ai-engineer', 'data-analyst']

export const DEFAULT_SETTINGS: NaukriSettings = { enabled: true, everyMinutes: 60, searches: DEFAULT_SEARCHES, pagesPerSearch: 2, keep: 200, minFit: 30, applyEnabled: false, dailyApplyCap: 15 }

const pageUrl = (slug: string, page: number): string => `https://www.naukri.com/${slug}-jobs${page > 1 ? `-${page}` : ''}?jobAge=1&sort=f&experience=1`

/** Clean a settings patch: numbers kept in a sensible range, search words reduced to safe slugs. Anything else is ignored. */
export function cleanSettings(patch: Partial<NaukriSettings>, base: NaukriSettings): NaukriSettings {
  const num = (v: unknown, lo: number, hi: number, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d)
  const slugs = Array.isArray(patch.searches) ? patch.searches.map((s) => String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')).filter(Boolean).slice(0, 12) : base.searches
  return {
    enabled: typeof patch.enabled === 'boolean' ? patch.enabled : base.enabled,
    everyMinutes: num(patch.everyMinutes ?? base.everyMinutes, 30, 1440, base.everyMinutes),
    searches: slugs.length ? slugs : base.searches,
    pagesPerSearch: num(patch.pagesPerSearch ?? base.pagesPerSearch, 1, 4, base.pagesPerSearch),
    keep: num(patch.keep ?? base.keep, 20, 1000, base.keep),
    minFit: num(patch.minFit ?? base.minFit, 0, 90, base.minFit),
    applyEnabled: typeof patch.applyEnabled === 'boolean' ? patch.applyEnabled : base.applyEnabled,
    dailyApplyCap: num(patch.dailyApplyCap ?? base.dailyApplyCap, 1, 50, base.dailyApplyCap)
  }
}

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
    stored = { v: 1, settings: { ...DEFAULT_SETTINGS, ...(old?.settings ?? {}), ...(old && !old.v ? { enabled: true } : {}) }, jobs: old?.jobs ?? [], runs: old?.runs ?? [] }
    return stored
  }
  const save = async (s: Stored): Promise<void> => { stored = s; await d.io.write(STATE, JSON.stringify(s)) }
  const profile = async (): Promise<ProfileFile | null> => { try { return JSON.parse((await d.io.read(PROFILE)) ?? '') as ProfileFile } catch { return null } }

  const view = (j: IndexedJob, p: MatchProfile | null): NaukriJobView => {
    const m = p ? scoreJob(j, p) : { score: 0, reasons: [] }
    return { key: j.key, title: j.title, company: j.company, location: j.location, remote: j.remote, experience: j.experience ?? null, skills: j.skills ?? [], url: j.url,
      postedText: j.postedText ?? null, salaryText: j.salaryText, snippet: j.snippet, firstSeen: j.firstSeen, lastSeen: j.lastSeen, score: m.score, reasons: m.reasons }
  }

  const nextRunAt = (s: Stored): string | null => (s.settings.enabled ? new Date((s.runs[0] ? Date.parse(s.runs[0].at) + s.settings.everyMinutes * 60_000 : now())).toISOString() : null)

  return {
    async state(): Promise<NaukriState> {
      const s = await load(); const p = await profile()
      return { settings: s.settings, jobs: s.jobs.filter((j) => !j.closed).map((j) => view(j, p?.match ?? null)).filter((j) => !p?.match || j.score >= s.settings.minFit), runs: s.runs, running, progress, nextRunAt: nextRunAt(s), profileReady: Boolean(p?.match) }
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
            const res = await d.http.get(pageUrl(slug, page), { timeoutMs: 45000 })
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
        await save({ ...s, jobs, runs: [log, ...s.runs].slice(0, MAX_RUNS) })
        return log
      } finally { running = false; progress = null; changed() }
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
