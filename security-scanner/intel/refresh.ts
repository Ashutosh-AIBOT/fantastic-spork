import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { atomicWriteFileSync } from '../../src/main/storage/atomic-write'
import type { IocFeedUpdateResult } from '../../src/shared/laptop'
import { dedupeAndFormatIocs, getDefaultIocFilePath, updateIocFeeds } from '../core/ioc-feeds'
import { getFeedFreshness, INTEL_FEEDS, updateIntelFeed, type FeedFreshness, type IntelFetchFn } from './feeds'

/** Feeds v2 adds on top of the classic ThreatFox/URLhaus/OTX update: plain-text IOC lists the scans can match directly. */
const V2_IOC_FEEDS = ['feodo'] as const

export interface ThreatIntelRefresh extends IocFeedUpdateResult {
  /** Age of every v2 feed; a never-downloaded or > 3-day-old feed is `stale` (lowers the Full scan confidence). */
  freshness: FeedFreshness[]
}

export const defaultIntelRoot = (): string => join(homedir(), '.cosmic-security', 'intel')

/**
 * One threat-intel refresh: the classic feeds, then the v2 feeds (size cap, previous version kept on failure),
 * merged into the single IOC file every scan reads (PolinRider --ioc-file, the L2 socket check).
 */
export async function refreshThreatIntel(opts: { iocFilePath?: string; intelRoot?: string; fetchImpl?: typeof fetch } = {}): Promise<ThreatIntelRefresh> {
  const iocFilePath = opts.iocFilePath ?? getDefaultIocFilePath()
  const intelRoot = opts.intelRoot ?? defaultIntelRoot()
  const base = await updateIocFeeds({ iocFilePath, fetchImpl: opts.fetchImpl })
  const sources = [...base.sources]
  const extra: string[] = []
  for (const id of V2_IOC_FEEDS) {
    const spec = INTEL_FEEDS.find((f) => f.id === id)!
    try {
      const out = await updateIntelFeed({ spec, intelRoot, fetchFn: opts.fetchImpl as unknown as IntelFetchFn | undefined })
      const payload = join(intelRoot, id, 'current', 'payload.txt')
      const lines = existsSync(payload) ? readFileSync(payload, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')) : []
      extra.push(...lines)
      sources.push({ name: spec.name, count: lines.length, ok: out.ok, note: out.ok ? undefined : `${out.error ?? 'failed'}${lines.length ? ' (kept the previous list)' : ''}` })
    } catch (e) {
      sources.push({ name: spec.name, count: 0, ok: false, note: e instanceof Error ? e.message : String(e) })
    }
  }
  const current = existsSync(iocFilePath) ? readFileSync(iocFilePath, 'utf8').split('\n') : []
  const merged = dedupeAndFormatIocs([...current, ...extra])
  mkdirSync(dirname(iocFilePath), { recursive: true, mode: 0o700 })
  atomicWriteFileSync(iocFilePath, `# Cosmic Security Extra IOCs (updated ${new Date().toISOString()})\n${merged.join('\n')}${merged.length ? '\n' : ''}`, { mode: 0o600 })
  return { ...base, iocFilePath, totalIndicators: merged.length, sources, freshness: INTEL_FEEDS.map((f) => getFeedFreshness(intelRoot, f.id)) }
}

/** Days since the v2 IOC feeds were last refreshed (the oldest one), or null when never. */
export function intelAgeDays(intelRoot = defaultIntelRoot()): number | null {
  const ages = V2_IOC_FEEDS.map((id) => getFeedFreshness(intelRoot, id).ageDays)
  return ages.some((a) => a === null) ? null : Math.max(...(ages as number[]))
}
