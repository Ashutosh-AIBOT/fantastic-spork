import { join } from 'node:path'
import { homedir } from 'node:os'
import { handleInvoke } from '../ipc/handle'
import { IpcChannels } from '../../shared/ipc-contract'
import { WorkJournal } from './journal'
import { rollupDay, isDay, localDay } from '../../shared/report-centre'
import { queryFeed, type FeedItem, type FeedKind, type FeedQuery } from '../../shared/report-feed'
import { ScrapeTally, researchLine, morningLines, type Line } from './adapters'
import type { MorningRoutineReport } from '../../shared/laptop-routine'
import { applyPrefsCached } from '../../shared/job-filter'
import { scraperControl } from '../scraper-control'
import { buildFeed, createFeedCache, realSources, type FeedSources } from './feeds'

export { WorkJournal } from './journal'
export { markTask } from './tasks'
export { SystemTasks, type SystemTimes } from './system-tasks'
import { SystemTasks, type SystemTimes } from './system-tasks'
import { markTask } from './tasks'
let journal: WorkJournal | null = null
/** The app's work journal (created on first use; `~/.cosmic/report/work`). */
export const workJournal = (dir = join(homedir(), '.cosmic', 'report', 'work')): WorkJournal => (journal ??= new WorkJournal(dir))

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })

/** Report Centre channels: one day of Xomni work, the list of days, and a note the owner writes by hand. */
let sources: FeedSources | null = null
const feedCache = createFeedCache()
const cache = new Map<FeedKind, { at: number; items: FeedItem[] }>()
/** Jobs / leads from every source (built at most every 5 minutes: the scrapers hold ~1,500 lists). */
export function feedItems(kind: FeedKind, now = Date.now()): FeedItem[] {
  const c = cache.get(kind)
  if (c && now - c.at < 300_000) return c.items
  const items = sources ? buildFeed(kind, sources, feedCache) : []
  cache.set(kind, { at: now, items }); return items
}
/** Jobs the person's own choices (roles, years, places) leave, then the page's filters. Leads and a person with no saved choices see the whole feed. */
export function runFeed(q: FeedQuery, now = Date.now()): ReturnType<typeof queryFeed> {
  let items = feedItems(q.kind, now); let hidden: Record<string, number> | undefined
  if (q.kind === 'jobs' && q.personId) { const p = scraperControl().get(q.personId).jobs; if (p.roles.length || p.skipWords.length || p.remoteOnly || p.places.length || p.maxYears < 40) { const r = applyPrefsCached(items, p); items = r.items; hidden = r.hidden } }
  return { ...queryFeed(items, q, now), hidden, basis: sources?.basis?.() }
}

/** Tells the feeds where the scrapers' database and the Naukri state are (the app's user-data folder). */
export const useFeedFolder = (userData: string): void => { sources = realSources(userData); cache.clear() }

export function registerReportCentre(j: WorkJournal = workJournal()): void {
  j.prune()
  handleInvoke(IpcChannels.ReportWorkDay, async (day?: string) => { try { const d = isDay(day) ? day : localDay(Date.now()); return { ok: true as const, value: rollupDay(d, j.readDay(d)) } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.ReportWorkDays, async () => { try { return { ok: true as const, value: j.listDays() } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.ReportWorkRecent, async (days?: number) => { try { return { ok: true as const, value: j.recent(Math.min(Math.max(Number(days) || 14, 1), 90)) } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.ReportTaskUpdate, async (q: { day?: string; taskId: string; status: string; note?: string }) => { try { const r = markTask(j, q ?? ({} as never)); return r.ok ? { ok: true as const, value: r.event } : { ok: false as const, error: r.error } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.ReportFeed, async (q: FeedQuery) => { try { return { ok: true as const, value: runFeed({ ...q, kind: q?.kind === 'leads' ? 'leads' : 'jobs' }) } } catch (e) { return fail(e) } })
}

const log = (l: Line | null, source: string): void => { if (l) try { workJournal().record({ ...l, source }, source) } catch { /* the journal never stops the work it describes */ } }
const tally = new ScrapeTally()
/** Called by the scrapers after every run: one summary line every 30 minutes. */
export const noteScrapeRun = (run: { items: number; newItems: number; outcome: string }): void => log(tally.add(run, Date.now()), 'scrapers')
/** Called when a research job ends. */
export const noteResearch = (job: Parameters<typeof researchLine>[0]): void => log(researchLine(job), 'research')
/** Called when the morning routine has written its report. */
export const noteMorning = (r: MorningRoutineReport): void => { for (const l of morningLines(r)) log(l, 'morning-routine') }

/** Puts the system's own steps (learning times, Mirror, sync, old-chat summary) on today's Xomni Work page and keeps their status true (checked every 5 minutes). */
export function registerSystemTasks(times: () => SystemTimes, j: WorkJournal = workJournal()): SystemTasks {
  const t = new SystemTasks({ journal: j, times })
  const first = setTimeout(() => { try { t.tick() } catch { /* the page only misses the lines */ } }, 180_000); first.unref() // after the catch-up runs of the day brain (40 s), learning (60 s), Mirror (90 s) and sync (120 s), so a laptop that was off is not reported as having missed what it just caught up
  const every = setInterval(() => { try { t.tick() } catch { /* same */ } }, 5 * 60_000); every.unref()
  return t
}
