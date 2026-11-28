import type { SiteSummaryRecord } from '../types'

export type SiteClass =
  | 'jobs'
  | 'leads'
  | 'trending'
  | 'country-news'
  | 'events'
  | 'market'
  | 'domains'
  | 'leaders'
  | 'companies'

export type Mode = 'daily' | 'weekly'

export const DAILY_CLASSES: readonly SiteClass[] = [
  'jobs',
  'leads',
  'trending',
  'country-news',
  'events',
  'market'
]

const PREFIX_CLASS: ReadonlyArray<[string, SiteClass]> = [
  ['jb-', 'jobs'],
  ['ld-', 'leads'],
  ['tr-', 'trending'],
  ['cn-', 'country-news'],
  ['es-', 'events'],
  ['mk-', 'market'],
  ['wl-', 'leaders'],
  ['wc-', 'companies']
]

const WEEKLY_SET = new Set<SiteClass>(['domains', 'leaders', 'companies'])

/** Classifies a website into its collection class by id prefix first, then domain range. */
export function classOf(site: Pick<SiteSummaryRecord, 'id' | 'domain'>): SiteClass {
  for (const [prefix, cls] of PREFIX_CLASS) {
    if (site.id.startsWith(prefix)) return cls
  }
  const d = site.domain ?? -1
  if (d >= 1000 && d < 2000) return 'leaders'
  if (d >= 2000 && d < 3000) return 'companies'
  return 'domains'
}

/** Returns whether a website is scheduled daily or weekly. */
export function modeOf(site: Pick<SiteSummaryRecord, 'id' | 'domain'>): Mode {
  return WEEKLY_SET.has(classOf(site)) ? 'weekly' : 'daily'
}
