import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import data from './websites.json'
import type {
  Registry, SiteKind, SiteSummaryRecord, SiteRecord, SourceRecord, SourcesFile
} from './types'

export const registry = data as Registry

export function sitesOf(kind: SiteKind): SiteSummaryRecord[] {
  return registry.sites.filter((s) => s.kind === kind)
}

export function siteById(id: string): SiteSummaryRecord | undefined {
  return registry.sites.find((s) => s.id === id)
}

/** The packaged app has the file beside its resources; in dev Electron's own resources folder has none, so the project folder is used. */
const candidates = [(process as NodeJS.Process & { resourcesPath?: string }).resourcesPath, process.cwd()].filter((r): r is string => Boolean(r)).map((r) => join(r, 'resources', 'website-scraper-sources.json'))
const DEFAULT_SOURCES = candidates.find((f) => existsSync(f)) ?? candidates[0]
let cached: SourcesFile | undefined

/** Main-process only. The big per-source file is loaded once, on first use. */
export function loadSources(siteId: string, file = DEFAULT_SOURCES): SourceRecord[] {
  cached ??= JSON.parse(readFileSync(file, 'utf8')) as SourcesFile
  return cached.sites[siteId] ?? []
}

export async function siteRecordById(id: string, file = DEFAULT_SOURCES): Promise<SiteRecord | undefined> {
  const summary = siteById(id)
  if (!summary) return undefined
  return {
    ...summary,
    domainName: null, country: 'global', statusReason: null, adapter: null,
    schedule: { timesPerDay: 3, windowStartHour: 6, windowEndHour: 22 },
    latestN: 50, killSwitch: false, robots: 'unknown', tos: 'unknown', notes: '',
    sources: loadSources(id, file)
  }
}
