// scripts/import-domain-sources.mjs
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
// The folder of .md files: `--from <folder>` (it is no longer kept next to the app; the data now lives in the domain folders' websites.json).
const fromArg = process.argv.indexOf('--from')
const DATA = fromArg > 0 ? process.argv[fromArg + 1] : join(ROOT, '..', 'Domain_Sources_v2')
export const OUT = join(ROOT, 'src/All-Scrapping/tester-website-scrapers/shared-website-scraper/websites.json')
export const SOURCES_OUT = join(ROOT, 'resources/website-scraper-sources.json')

const SECTION_KIND = [
  [/official/i, 'official'], [/news and magazines/i, 'news'], [/newsletters/i, 'newsletter'],
  [/research/i, 'research'], [/data,? databases/i, 'tool'], [/create an account/i, 'account'],
  [/learn/i, 'learn'], [/communities/i, 'community'], [/youtube and video/i, 'video']
]
export const slug = (host) => host.toLowerCase().replace(/^www\./, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const hostOf = (url) => new URL(url).hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '')

export function parseDomainFile(text, fileName) {
  const domain = Number(/^(\d{3})_/.exec(fileName)?.[1] ?? NaN)
  const title = /^#\s+(.+)$/m.exec(text)?.[1] ?? fileName
  const domainName = title.replace(/^Domain\s*\d+\s*[—-]\s*/i, '').trim()
  const out = []
  let section = '', lineNo = 0
  for (const line of text.split(/\r?\n/)) {
    lineNo++
    if (line.startsWith('## ')) { section = line.slice(3).trim(); continue }
    if (!/^\|\s*\d+\s*\|/.test(line)) continue
    const cells = line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())
    const five = cells.length >= 5 && /^https?:\/\//.test(cells[2])
    const url = cells[2]
    if (!/^https?:\/\//.test(url)) throw new Error(`${fileName}:${lineNo}: bad URL "${url}"`)
    const nameRaw = cells[1]
    const india = nameRaw.includes('🇮🇳')
    const kind = SECTION_KIND.find(([re]) => re.test(section))?.[1] ?? 'trend'
    out.push({
      domain, domainName, section, sectionKind: kind, line: lineNo,
      name: nameRaw.replace('🇮🇳', '').trim(), url,
      use: five ? cells[4] : cells[3],
      sourceType: five ? cells[3] : null,
      india, country: india ? 'IN' : 'global'
    })
  }
  return out
}

export function mergeSources(rows) {
  const sites = new Map()
  const urls = new Set()
  for (const row of rows) {
    const host = hostOf(row.url)
    if (!sites.has(host)) {
      sites.set(host, {
        id: slug(host), name: row.name, host, url: row.url, kind: 'source',
        domain: row.domain, domainName: row.domainName,
        country: row.country, status: 'pending', statusReason: null, adapter: null,
        schedule: { timesPerDay: 3, windowStartHour: 6, windowEndHour: 22 },
        latestN: 50, killSwitch: false, robots: 'unknown', tos: 'unknown', notes: '', sources: []
      })
    }
    urls.add(row.url)
    sites.get(host).sources.push({
      id: `${slug(host)}-${row.domain}-${row.line}`, name: row.name, url: row.url,
      use: row.use, section: row.section, sectionKind: row.sectionKind,
      sourceType: row.sourceType, india: row.india,
      methodHint: row.sectionKind === 'video' ? 'feed' : row.sectionKind === 'research' ? 'api' : 'feed',
      rung: null, lastRunAt: null, error: null
    })
  }
  return { sites: [...sites.values()].sort((a, b) => a.id.localeCompare(b.id)), sourceRows: rows.length, uniqueUrls: urls.size, hosts: sites.size }
}

export function buildRegistry(parsed, jobPortals) {
  const merged = mergeSources(parsed)
  const taken = new Set(merged.sites.map((s) => s.id))
  const jobs = jobPortals.map((p) => {
    const base = p.id ?? slug(hostOf(p.url))
    const id = taken.has(base) ? `${base}-jobs` : base
    taken.add(id)
    return { ...p, id, kind: 'job', sources: (p.sources ?? []).map((s) => ({ ...s, id: s.id.replace(base, id) })) }
  })
  const overridesFile = join(ROOT, 'scripts/data/site-overrides.json')
  const overrides = existsSync(overridesFile) ? JSON.parse(readFileSync(overridesFile, 'utf8')) : {}
  return {
    version: 1, generatedFrom: 'Domain_Sources_v2',
    generatedAt: '2026-11-17T00:00:00.000Z',
    stats: { domainFiles: 101, sourceRows: merged.sourceRows, uniqueUrls: merged.uniqueUrls, hosts: merged.hosts },
    sites: [...merged.sites, ...jobs].map((s) => ({ ...s, ...(overrides[s.id] ?? {}) })).sort((a, b) => a.id.localeCompare(b.id))
  }
}

export function parseAll() {
  const files = readdirSync(DATA).filter((f) => /^\d{3}_.*\.md$/.test(f)).sort()
  const parsed = files.flatMap((f) => parseDomainFile(readFileSync(join(DATA, f), 'utf8'), f))
  const jobPortals = JSON.parse(readFileSync(join(ROOT, 'scripts/data/job-portals.json'), 'utf8'))
  return buildRegistry(parsed, jobPortals)
}

/** The app bundle gets only the small registry. Per-source rows live in resources/
 * and are loaded on demand by the main process, never bundled into renderer code. */
export function splitForApp(full) {
  return {
    slim: {
      version: full.version, generatedFrom: full.generatedFrom, generatedAt: full.generatedAt,
      stats: full.stats,
      sites: full.sites.map(({ id, name, host, url, kind, domain, status }) => ({ id, name, host, url, kind, domain, status }))
    },
    sources: {
      version: full.version, generatedAt: full.generatedAt,
      sites: Object.fromEntries(full.sites.map((s) => [s.id, s.sources]))
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check')
  const { slim, sources } = splitForApp(parseAll())
  const files = [[OUT, slim], [SOURCES_OUT, sources]]
  let stale = 0
  for (const [path, value] of files) {
    const next = JSON.stringify(value, null, 2) + '\n'
    if (check) {
      if (!existsSync(path) || readFileSync(path, 'utf8') !== next) { console.error(`out of date: ${path}`); stale++ }
    } else { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, next); console.log(`wrote ${path}`) }
  }
  if (check && stale) process.exit(1)
}
