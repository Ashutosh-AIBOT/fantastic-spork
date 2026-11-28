import { TraceDenied, withTrace, type TraceDeps } from '../../../../shared/trace'
import { RobotsDenied } from '../http/fetcher'
import { deriveHealth, type RunRecord } from '../health'
import type { StateStore } from '../state/site-state'
import { failureOf, step, type LadderState } from './ladder'
import type { ScraperStore } from '../store/latest'
import type { HealthLogStore } from '../store/health-log'
import type { HistoryStore } from '../store/history'
import type { StatsLadder, StatsStore } from './stats'
import type { PoliteHttp, ScrapeOutcome, SiteConfig, SiteRecord, SiteScraper, SourceRecord } from '../types'

export interface RunDeps { http: PoliteHttp; store: ScraperStore; sink: TraceDeps['sink']; now?: () => number; /** When given, the site's numbers (total, new a day, health) are updated after every run. */ stats?: StatsStore; /** When given, everything a read finds is also kept by day. */ history?: HistoryStore; state?: StateStore; healthLog?: HealthLogStore }
export interface RunInput {
  site: SiteRecord; source: SourceRecord; config: SiteConfig; scraper: SiteScraper
  /** The power id the run is traced under (e.g. the engine suite id), and the card that asked, if any. */
  suiteId: string; cardId?: string; signal?: AbortSignal
}

/**
 * Run one site once: robots and rate limits are inside `http`, the site's own scraper reads the page, the items go to the store,
 * the run goes to the run log and exactly ONE trace event is written. Failures become a RunRecord (blocked or error), never a throw.
 */
export async function runSite(deps: RunDeps, input: RunInput): Promise<RunRecord> {
  const now = deps.now ?? Date.now
  const started = now()
  const { site, source } = input
  let outcome: ScrapeOutcome | null = null
  let failure: { kind: 'blocked' | 'error'; reason: string } | null = null
  try {
    outcome = await withTrace(
      {
        event: 'website-scrapers.run', suiteId: input.suiteId, controller: 'website-scrapers', cardId: input.cardId, signal: input.signal,
        meta: { siteId: site.id, sourceId: source.id },
        classify: (r) => {
          const o = r as ScrapeOutcome
          if (o.health === 'blocked') return { outcome: 'denied', reason: o.reason }
          return o.items.length === 0 && !o.unchanged ? { outcome: 'error', reason: o.reason ?? 'No items found' } : { outcome: 'ok' }
        }
      },
      () => input.scraper.scrape({ site, source, config: input.config, http: deps.http, now, signal: input.signal ?? new AbortController().signal }),
      { sink: deps.sink, now }
    )
  } catch (e) {
    failure = e instanceof RobotsDenied ? { kind: 'blocked', reason: e.message } : e instanceof TraceDenied ? { kind: 'blocked', reason: e.message } : { kind: 'error', reason: e instanceof Error ? e.message : String(e) }
  }
  let newItems = 0
  if (outcome && outcome.items.length > 0) { newItems = await deps.store.putItems(source.id, outcome.items, input.config.latestN ?? site.latestN); await deps.history?.add(site.id, outcome.items).catch(() => undefined) }
  // A feed or API that answered properly but has nothing new (arXiv announces nothing at weekends) is quiet, not broken: nothing went wrong (no refusal, no error, no reason given).
  const quiet = !failure && !!outcome && outcome.items.length === 0 && !outcome.unchanged && !outcome.reason && outcome.health === 'healthy' && (outcome.rung === 'feed' || outcome.rung === 'api')
  const run: RunRecord = failure
    ? { at: started, outcome: failure.kind, rung: null, items: 0, newItems: 0, durationMs: now() - started, reason: failure.reason }
    : {
        at: started, rung: outcome!.rung, items: outcome!.items.length, newItems, durationMs: now() - started, reason: quiet ? 'The feed answered and has nothing new right now.' : outcome!.reason,
        outcome: outcome!.health === 'blocked' ? 'blocked' : outcome!.items.length === 0 && !outcome!.unchanged && !quiet ? 'empty' : 'ok'
      }
  await deps.store.addRun(site.id, run)
  let ladderSummary: StatsLadder | undefined
  if (deps.state) {
    const prev: LadderState = (await deps.state.get(site.id)).ladder ?? { kind: 'reading' }
    const fail = failureOf(run)
    const next = step(prev, fail ? { type: 'read-failed', failure: fail, reason: run.reason ?? fail, at: run.at } : { type: 'read-ok', at: run.at })
    await deps.state.patch(site.id, { ladder: next }).catch(() => undefined)
    ladderSummary = { kind: next.kind, reason: 'reason' in next ? next.reason : (run.reason ?? ''), ...(next.kind === 'retrying' ? { round: next.round } : {}), ...(next.kind === 'replaced' ? { by: next.by } : {}) }
    if (deps.healthLog && prev.kind !== next.kind) {
      await deps.healthLog.append(site.id, { at: run.at, kind: 'ladder', ok: next.kind === 'reading', from: prev.kind, to: next.kind, reason: run.reason }).catch(() => undefined)
    }
  }
  await deps.healthLog?.append(site.id, { at: run.at, kind: 'read', ok: run.outcome === 'ok', rung: run.rung ?? undefined, count: run.items, reason: run.reason }).catch(() => undefined)
  if (deps.stats) { const total = (await deps.store.items(source.id)).length; await deps.stats.record(site.id, run, total, deriveHealth(await deps.store.runs(site.id)).health, ladderSummary).catch(() => undefined) }
  return run
}
