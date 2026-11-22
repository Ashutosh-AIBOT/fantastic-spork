import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  validateCardDescriptor, validateRegistry, validateSuiteDescriptor,
  type CardDescriptor, type CollectionRegistry, type SuiteDescriptor
} from '../../src/shared/collections'
import { extractSpecifiers } from './helpers/boundaries'
import { SRC_ROOT, UPDATE_BASELINES, countLines, posixRel, readText, walk, writeJson } from './helpers/source-files'

/** Rules for src/cards-collection, the four sections of src/All-Scrapping, src/xomni and src/components. */
const MAX_LINES = 120
/** Files that were already bigger when they moved here. Each may only shrink; new code is held to MAX_LINES. */
const LEGACY_FILE = join(__dirname, 'collections-legacy.json')
const legacy: Record<string, number> = existsSync(LEGACY_FILE) ? JSON.parse(readFileSync(LEGACY_FILE, 'utf8')) : {}
const sizeOf = (f: string): number => countLines(readText(f))
const rootFiles = (): string[] => ROOTS.flatMap((r) => walk(join(SRC_ROOT, r), (n) => /\.(ts|tsx|css)$/.test(n)))
const ROOTS = ['cards-collection', 'All-Scrapping/suites-collection', 'All-Scrapping/domains-scrapper', 'All-Scrapping/jobs-scrapper', 'All-Scrapping/leads-scrapper', 'All-Scrapping/world-scrapper', 'All-Scrapping/tester-website-scrapers', 'All-Scrapping/world-leaders', 'xomni', 'components']
const ALL = join(SRC_ROOT, 'All-Scrapping')
/** Registry names are `<group>/<folder>`. Two of the old groups are sections of their own now: the domains scrapper and the website scrapers (folder `tester-website-scrapers`). */
const SECTIONS: Array<[string, string]> = [['domains-scrapper', 'domains-scrapper'], ['jobs-scrapper', 'jobs-scrapper'], ['leads-scrapper', 'leads-scrapper'], ['world-scrapper', 'world-scrapper'], ['website-scrapers', 'tester-website-scrapers']]
const keyOf = (abs: string): string | null => {
  const rel = relative(ALL, abs).split(sep)
  if (rel[0] === 'suites-collection') return rel.slice(1).join('/')
  const sec = SECTIONS.find(([, dir]) => dir === rel[0])
  return sec ? [sec[0], ...rel.slice(1)].join('/') : null
}
const dirOfKey = (key: string): string => {
  const [g, ...rest] = key.split('/'); const sec = SECTIONS.find(([k]) => k === g)
  return sec ? join(ALL, sec[1], ...rest) : join(ALL, 'suites-collection', key)
}
const groupDirs = (): Array<[string, string]> => [...dirs(join(ALL, 'suites-collection')).map((d): [string, string] => [d.split(sep).pop()!, d]), ...SECTIONS.map(([g, d]): [string, string] => [g, join(ALL, d)])]
const json = <T>(p: string): T => JSON.parse(readFileSync(p, 'utf8')) as T
const dirs = (d: string): string[] =>
  existsSync(d) ? readdirSync(d).filter((n) => statSync(join(d, n)).isDirectory()).map((n) => join(d, n)) : []
const allDirs = (d: string): string[] => dirs(d).flatMap((c) => [c, ...allDirs(c)])

const registry = json<CollectionRegistry>(join(SRC_ROOT, 'registry.json'))

/**
 * Deliberate exception for the website-scrapers group: it has two real engine suites
 * (registered in src/registry.json once implemented) plus two SUPPORT folders that are
 * not suites: the shared kit and the per-site adapter folders. These support folders are
 * loaded from websites.json at runtime, so listing 8,000+ of them in registry.json would
 * explode the Add Power page and the generated doors. They still need AGENTS.md and
 * still obey the 120-line rule; only the "must be a registered suite" and sibling-import
 * checks are relaxed, and only for the exact paths below.
 */
const SCRAPER_GROUPS = ['website-scrapers', 'domains-scrapper', 'jobs-scrapper', 'leads-scrapper', 'world-scrapper']
const SCRAPER_SUPPORT = ['website-scrapers/shared-website-scraper', 'website-scrapers/website-control', 'jobs-scrapper/shared-jobportal', 'jobs-scrapper/shared-job-readers', 'leads-scrapper/shared-lead-readers', ...SCRAPER_GROUPS.map((g) => `${g}/sites`)]
/** A workspace folder of the Jobs or Leads Scrapper: generated data with a workspace.json, not a suite. */
const isBoardWorkspace = (p: string): boolean => { const [g, w] = p.split('/'); return (g === 'jobs-scrapper' || g === 'leads-scrapper' || g === 'world-scrapper') && Boolean(w) && existsSync(join(ALL, g, w, 'workspace.json')) }
const isScraperSupport = (p: string): boolean =>
  SCRAPER_SUPPORT.some((s) => p === s || p.startsWith(s + '/')) || /^domains-scrapper\/\d{2}-/.test(p) || isBoardWorkspace(p) // the group folders of the 100 domains and the workspaces of the Jobs and Leads Scrapper (data, not suites)

describe('registry.json', () => {
  it('is valid', () => expect(validateRegistry(registry)).toEqual([]))
  it.each(registry.cards)('card %s has a valid card.json named like its folder', (name) => {
    const file = join(SRC_ROOT, 'cards-collection', name, 'card.json')
    expect(existsSync(file)).toBe(true)
    const card = json<CardDescriptor>(file)
    expect(validateCardDescriptor(card)).toEqual([])
    expect(card.id).toBe(name)
  })
  it.each(registry.suites)('suite %s has a valid suite.json in the right group', (name) => {
    const file = join(dirOfKey(name), 'suite.json')
    expect(existsSync(file)).toBe(true)
    const suite = json<SuiteDescriptor>(file)
    expect(validateSuiteDescriptor(suite)).toEqual([])
    expect(suite.group).toBe(name.split('/')[0])
  })
  it('templates are valid too', () => {
    expect(validateCardDescriptor(json(join(SRC_ROOT, 'cards-collection/_template/card.json')))).toEqual([])
    expect(validateSuiteDescriptor(json(join(ALL, 'suites-collection/_template/suite.json')))).toEqual([])
  })
  it('every card and suite folder on disk is listed (nothing hidden)', () => {
    const cards = dirs(join(SRC_ROOT, 'cards-collection')).map((d) => d.split(sep).pop()!).filter((n) => n !== '_template')
    expect(cards.sort()).toEqual([...registry.cards].sort())
    const suites = groupDirs().flatMap(([g, dir]) => dirs(dir).map((s) => `${g}/${s.split(sep).pop()}`))
      .filter((n) => !n.includes('_template') && !isScraperSupport(n))
    expect(suites.sort()).toEqual([...registry.suites].sort())
  })
})

describe.each(ROOTS)('src/%s shape', (root) => {
  const base = join(SRC_ROOT, root)
  it('every folder has an AGENTS.md with Purpose, Rules and Test', () => {
    const bad = [base, ...allDirs(base)].filter((d) => {
      const f = join(d, 'AGENTS.md')
      if (!existsSync(f)) return true
      const t = readText(f)
      return !['**Purpose:**', '**Rules:**', '**Test:**'].every((h) => t.includes(h))
    })
    expect(bad.map((d) => relative(SRC_ROOT, d))).toEqual([])
  })
  it(`no source file is over ${MAX_LINES} lines (except grandfathered ones, which may not grow)`, () => {
    const big = walk(base, (n) => /\.(ts|tsx|css)$/.test(n)).filter((f) => {
      const lines = sizeOf(f)
      return lines > MAX_LINES && !(posixRel(f) in legacy && lines <= legacy[posixRel(f)])
    })
    expect(big.map((f) => relative(SRC_ROOT, f))).toEqual([])
  })
})

describe('isolation between siblings', () => {
  /** The folder a file belongs to at the given depth, in the registry's own naming (so the suite sections count as one collection). */
  const siblingOf = (root: string, depth: number, file: string): string | null => {
    const parts = (root === 'suites-collection' ? keyOf(file)?.split('/') : relative(join(SRC_ROOT, root), file).split(sep)) ?? []
    return parts.length > depth ? parts.slice(0, depth).join('/') : null
  }
  const filesOf = (root: string): string[] => (root === 'suites-collection' ? ['suites-collection', ...SECTIONS.map(([, d]) => d)].flatMap((d) => walk(join(ALL, d), (n) => /\.(ts|tsx)$/.test(n))) : walk(join(SRC_ROOT, root), (n) => /\.(ts|tsx)$/.test(n)))
  const inside = (root: string, target: string): boolean => (root === 'suites-collection' ? keyOf(target + '.ts') !== null : target.startsWith(join(SRC_ROOT, root) + sep))
  const cases: [string, number][] = [['cards-collection', 1], ['suites-collection', 2], ['xomni', 1]]
  it.each(cases)('%s folders never import each other', (root, depth) => {
    const found: string[] = []
    for (const file of filesOf(root)) {
      const mine = siblingOf(root, depth, file)
      if (!mine) continue
      for (const spec of extractSpecifiers(readText(file)).filter((s) => s.startsWith('.'))) {
        const target = resolve(dirname(file), spec)
        if (!inside(root, target)) continue
        const theirs = siblingOf(root, depth, target + '.ts')
        const viaIndex = root === 'xomni' && /^\.\.\/[a-z-]+\/?$/.test(spec) // xomni parts may use each other's index
        const KIT = 'website-scrapers/shared-website-scraper'
        const scraperAllowed =
          // a scraper site (in any scraper group) uses the shared kit through its door
          (SCRAPER_GROUPS.some((g) => mine === `${g}/sites`) && theirs === KIT) ||
          // an engine loads the sites of its own group
          (mine === 'domains-scrapper/domain-engine' && theirs === 'domains-scrapper/sites') ||
          (mine === 'jobs-scrapper/job-engine' && theirs === 'jobs-scrapper/sites') ||
          // the job framework uses the kit; every job-portal suite uses the framework and the kit; the engine loads the portal suites of its group
          (mine === 'jobs-scrapper/shared-jobportal' && theirs === KIT) ||
          (mine.startsWith('jobs-scrapper/') && !['jobs-scrapper/job-engine', 'jobs-scrapper/sites'].includes(mine) && (theirs === KIT || theirs === 'jobs-scrapper/shared-jobportal')) ||
          (mine === 'jobs-scrapper/job-engine' && Boolean(theirs?.startsWith('jobs-scrapper/')))
        if (theirs && theirs !== mine && !viaIndex && !scraperAllowed) {
          found.push(`${relative(SRC_ROOT, file)} -> ${spec}`)
        }
      }
    }
    expect(found).toEqual([])
  })
})

describe('grandfathered large files', () => {
  if (UPDATE_BASELINES) {
    it('rewrites the legacy list', () => {
      const next: Record<string, number> = {}
      for (const f of rootFiles()) if (sizeOf(f) > MAX_LINES) next[posixRel(f)] = Math.min(sizeOf(f), legacy[posixRel(f)] ?? Infinity)
      writeJson(LEGACY_FILE, Object.fromEntries(Object.entries(next).sort(([a], [b]) => a.localeCompare(b))))
      expect(true).toBe(true)
    })
    return
  }
  it('has no stale entries: each listed file still exists and is still over the limit; lower the number when it shrinks', () => {
    const stale = Object.entries(legacy).filter(([path, max]) => !existsSync(join(SRC_ROOT, '..', path)) || sizeOf(join(SRC_ROOT, '..', path)) <= MAX_LINES || sizeOf(join(SRC_ROOT, '..', path)) < max)
    expect(stale.map(([p]) => p)).toEqual([])
  })
})
