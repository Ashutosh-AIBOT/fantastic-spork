export const OUT: string
export const SOURCES_OUT: string
export const slug: (host: string) => string
export const hostOf: (url: string) => string

export interface ParsedSource {
  domain: number
  domainName: string
  section: string
  sectionKind: string
  line: number
  name: string
  url: string
  use: string
  sourceType: string | null
  india: boolean
  country: string
}

export interface SourceEntry {
  id: string
  name: string
  url: string
  use: string
  section: string
  sectionKind: string
  sourceType: string | null
  india: boolean
  methodHint: string
  rung: null
  lastRunAt: null
  error: null
}

export interface Site {
  id: string
  name: string
  host: string
  url: string
  kind: string
  domain: number | null
  domainName: string | null
  country: string
  status: string
  statusReason: string | null
  adapter: string | null
  schedule: { timesPerDay: number; windowStartHour: number; windowEndHour: number }
  latestN: number
  killSwitch: boolean
  robots: string
  tos: string
  notes: string
  sources: SourceEntry[]
}

export interface MergeResult {
  sites: Site[]
  sourceRows: number
  uniqueUrls: number
  hosts: number
}

export interface Registry {
  version: number
  generatedFrom: string
  generatedAt: string
  stats: { domainFiles: number; sourceRows: number; uniqueUrls: number; hosts: number }
  sites: Site[]
}

export function parseDomainFile(text: string, fileName: string): ParsedSource[]
export function mergeSources(rows: ParsedSource[]): MergeResult
export function buildRegistry(parsed: ParsedSource[], jobPortals: Site[]): Registry
export function parseAll(): Registry
export function splitForApp(full: Registry): {
  slim: Omit<Registry, 'sites'> & { sites: Array<Pick<Site, 'id' | 'name' | 'host' | 'url' | 'kind' | 'domain' | 'status'>> }
  sources: { version: number; generatedAt: string; sites: Record<string, SourceEntry[]> }
}
