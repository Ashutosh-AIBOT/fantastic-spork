import { join } from 'node:path'
import { homedir } from 'node:os'
import { handleInvoke } from '../ipc/handle'
import { IpcChannels } from '../../shared/ipc-contract'
import { WorkJournal } from './journal'
import { rollupDay, isDay, localDay } from '../../shared/report-centre'
import { queryFeed, type FeedItem, type FeedKind, type FeedQuery } from '../../shared/report-feed'
import { ScrapeTally, researchLine, morningLines, type Line } from './adapters'
import type { MorningRoutineReport } from '../../shared/laptop-routine'
import { buildFeed, realSources, type FeedSources } from './feeds'

export { WorkJournal } from './journal'
let journal: WorkJournal | null = null
/** The app's work journal (created on first use; `~/.cosmic/report/work`). */
export const workJournal = (dir = join(homedir(), '.cosmic', 'report', 'work')): WorkJournal => (journal ??= new WorkJournal(dir))

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })

/** Report Centre channels: one day of Xomni work, the list of days, and a note the owner writes by hand. */
let sources: FeedSources | null = null
const cache = new Map<FeedKind, { at: number; items: FeedItem[] }>()
/** Jobs / leads from every source (built at most every 5 minutes: the scrapers hold ~1,500 lists). */
export function feedItems(kind: FeedKind, now = Date.now()): FeedItem[] {
  const c = cache.get(kind)
  if (c && now - c.at < 300_000) return c.items
  const items = sources ? buildFeed(kind, sources) : []
  cache.set(kind, { at: now, items }); return items
}
export const runFeed = (q: FeedQuery, now = Date.now()): ReturnType<typeof queryFeed> => ({ ...queryFeed(feedItems(q.kind, now), q, now), basis: sources?.basis?.() })

/** Tells the feeds where the scrapers' database and the Naukri state are (the app's user-data folder). */
export const useFeedFolder = (userData: string): void => { sources = realSources(userData); cache.clear() }

export function registerReportCentre(j: WorkJournal = workJournal()): void {
  j.prune()
  handleInvoke(IpcChannels.ReportWorkDay, async (day?: string) => { try { const d = isDay(day) ? day : localDay(Date.now()); return { ok: true as const, value: rollupDay(d, j.readDay(d)) } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.ReportWorkDays, async () => { try { return { ok: true as const, value: j.listDays() } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.ReportWorkRecent, async (days?: number) => { try { return { ok: true as const, value: j.recent(Math.min(Math.max(Number(days) || 14, 1), 90)) } } catch (e) { return fail(e) } })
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
