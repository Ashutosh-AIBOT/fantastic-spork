// @vitest-environment node
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { currentFiles, scanTree, slug, treeFiles } from '../../scripts/gen-all-scrapping.mjs'
import { DOMAINS, WORLD_LEADERS } from '../../src/All-Scrapping/catalog.generated'
import { CATALOG_POWERS, isCatalogPower } from '../../src/shared/powers'
import { suiteRegistry } from '../../src/shared/suites'
import { loadBranch, powersIn, ROOT } from '../../src/cards-collection/freelancer/renderer/add-power/tree-model'

// These tests walk the whole generated folder tree (about 1 s alone, ten times that when the full suite runs in parallel), so they get a longer limit than the default 15 s.
vi.setConfig({ testTimeout: 90_000 })

const ALL = join(__dirname, '../../src/All-Scrapping')
const dirs = (d: string): string[] => readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()
const json = <T>(p: string): T => JSON.parse(readFileSync(p, 'utf8')) as T

describe('generated folders are in step with their sources', () => {
  it('every file the generator owns exists with exactly its content (run node scripts/gen-all-scrapping.mjs)', () => {
    const files = currentFiles(); const stale: string[] = []
    for (const [rel, content] of Object.entries(files)) { const p = join(__dirname, '../..', rel); if (!existsSync(p) || readFileSync(p, 'utf8') !== content) stale.push(rel) }
    expect(stale.slice(0, 5)).toEqual([])
    expect(Object.keys(files).length).toBeGreaterThan(1400)
  }, 30000)
  it('slug makes safe, short folder names', () => {
    expect(slug('Space exploration and aerospace')).toBe('space-exploration-and-aerospace')
    expect(slug('Jürgen Schmidhuber')).toBe('jurgen-schmidhuber'); expect(slug('S. S. Rajamouli')).toBe('s-s-rajamouli'); expect(slug('A & B')).toBe('a-and-b'); expect(slug('???')).toBe('item')
    expect(slug('x'.repeat(80)).length).toBe(40)
  })
})

describe('the 100 domains and Trending, in their 13 groups', () => {
  const root = join(ALL, 'domains-scrapper'); const groups = dirs(root).filter((d) => /^\d{2}-/.test(d))
  it('has the 13 group folders (12 groups and Trending) directly inside domains-scrapper (beside domain-engine and sites), numbered 01 to 13, each with a doc and its card', () => {
    expect(dirs(root)).toEqual(expect.arrayContaining(['domain-engine', 'sites'])); expect(existsSync(join(root, 'domains'))).toBe(false)
    expect(groups).toHaveLength(13); expect(groups[12]).toBe('13-trending')
    groups.forEach((g, i) => { expect(g.startsWith(String(i + 1).padStart(2, '0') + '-'), g).toBe(true); expect(existsSync(join(root, g, 'AGENTS.md')), g).toBe(true); expect(json<{ domains: number }>(join(root, g, 'group.json')).domains, g).toBe(dirs(join(root, g)).length) })
    expect(groups).toEqual(expect.arrayContaining(['01-universe-and-the-physical-world', '06-technology', '02-life-on-earth']))
  })
  it('holds 101 domain folders (Trending is 000, the others 001 to 100) between the groups, each in the group its card names', () => {
    const numbers: number[] = []
    for (const g of groups) {
      const name = json<{ group: string }>(join(root, g, 'group.json')).group
      for (const d of dirs(join(root, g))) {
        expect(existsSync(join(root, g, d, 'AGENTS.md')), `${g}/${d}`).toBe(true)
        const card = json<{ n: number; group: string }>(join(root, g, d, 'domain.json')); expect(card.group, `${g}/${d}`).toBe(name); expect(d.startsWith(String(card.n).padStart(3, '0') + '-')).toBe(true); numbers.push(card.n)
      }
    }
    expect(numbers.sort((a, b) => a - b)).toEqual(Array.from({ length: 101 }, (_, i) => i))
  })
  it('the catalog and the powers list the same 101', () => {
    expect(DOMAINS).toHaveLength(101); expect(CATALOG_POWERS.filter((p) => p.group === 'domains')).toHaveLength(101)
    expect(new Set(DOMAINS.map((d) => d.id)).size).toBe(101)
  })
})

describe('world leaders', () => {
  const root = join(ALL, 'world-leaders'); const fields = dirs(root)
  it('has 23 fields, each with 20 to 50 people folders', () => {
    expect(fields).toHaveLength(23)
    for (const f of fields) { const n = dirs(join(root, f)).length; expect(n, f).toBeGreaterThanOrEqual(20); expect(n, f).toBeLessThanOrEqual(50) }
    expect(fields).toEqual(expect.arrayContaining(['trending-leaders', 'famous-richest-people', 'indian-top-founders', 'ai-leaders', 'biology-researchers', 'top-doctors', 'top-scientists', 'tech-founders']))
  })
  it('every person folder has a doc and a public card with name, role, country, field and, once researched, the short about text with its source (no money, nothing private)', () => {
    for (const f of fields) for (const p of dirs(join(root, f))) {
      expect(existsSync(join(root, f, p, 'AGENTS.md')), `${f}/${p}`).toBe(true)
      const card = json<Record<string, string>>(join(root, f, p, 'person.json'))
      expect(Object.keys(card).sort(), `${f}/${p}`).toEqual(expect.arrayContaining(['country', 'field', 'name', 'role'])); expect(Object.keys(card).filter((k) => !['country', 'field', 'name', 'role', 'about', 'aboutSource'].includes(k)), `${f}/${p}`).toEqual([])
      if (card.about) { expect(card.about, `${f}/${p}`).not.toMatch(/\$\s?\d|billion|million|net worth/i); expect(card.aboutSource).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\//) }
      expect(card.field).toBe(f); expect(card.name.length).toBeGreaterThan(2); expect(card.role.length).toBeGreaterThan(3)
    }
  })
  it('known people are where they should be, and the catalog matches the folders', () => {
    expect(existsSync(join(root, 'tech-founders/elon-musk/person.json'))).toBe(true); expect(existsSync(join(root, 'ai-leaders/geoffrey-hinton/person.json'))).toBe(true)
    expect(WORLD_LEADERS).toHaveLength(23)
    for (const f of WORLD_LEADERS) expect(f.people.length, f.key).toBe(dirs(join(root, f.key)).length)
  })
})

describe('the folder tree the Add Power page shows', () => {
  it('is the disk as it is now (run node scripts/gen-all-scrapping.mjs)', () => {
    const files = treeFiles(); const stale: string[] = []
    for (const [rel, content] of Object.entries(files)) { const p = join(__dirname, '../..', rel); if (!existsSync(p) || readFileSync(p, 'utf8') !== content) stale.push(rel) }
    expect(stale.slice(0, 5)).toEqual([])
    // the pre-split single file is gone; large branches live in their own chunks
    expect(existsSync(join(ALL, 'tree.generated.json'))).toBe(false)
    expect(Object.keys(files).some((r) => r.endsWith('tree.branches/world-scrapper.json'))).toBe(true)
  }, 30000)
  it('starts with the nine folders of All-Scrapping in the order people use them', () => {
    expect(ROOT.n).toBe('All-Scrapping'); expect(ROOT.c?.map((c) => c.n)).toEqual(['suites-collection', 'domains-scrapper', 'jobs-scrapper', 'leads-scrapper', 'world-scrapper', 'tester-website-scrapers', 'countries-scrapper', 'world-leaders', 'worldcompanies'])
    expect(scanTree().c?.[0].c?.map((c) => c.n)).toEqual(['_template', 'automation-flows', 'full-control'])
  })
  it('every folder says what it is for; every power it carries is a real suite, domain or field (195: 6 suites, 101 domains, 23 fields, 11 job and lead workspaces, 54 world workspaces)', async () => {
    // load every lazy branch so the walk below sees the full tree, as the page does after opening each folder
    await Promise.all((ROOT.c ?? []).map((c) => loadBranch(c.n)))
    const missing: string[] = []; const walkNode = (n: typeof ROOT, path: string): void => { if (!n.p && n.n !== 'All-Scrapping') missing.push(path); (n.c ?? []).forEach((c) => walkNode(c, `${path}/${c.n}`)) }
    walkNode(ROOT, ''); expect(missing.slice(0, 5)).toEqual([])
    const ids = powersIn(ROOT); expect(ids).toHaveLength(195)
    for (const id of ids) expect(Boolean(suiteRegistry.get(id)) || isCatalogPower(id), id).toBe(true)
  })
  it('a suite is one item of the page: slack has its power and no main, renderer, shared or files listed, and no code folder is shown anywhere', () => {
    const slack = ROOT.c![0].c!.find((c) => c.n === 'full-control')!.c!.find((c) => c.n === 'slack')!
    expect(slack.pw).toBe('slack'); expect(slack.c).toBeUndefined(); expect(slack.f).toBeUndefined()
    const code: string[] = []; const walkCode = (n: typeof ROOT, path: string): void => { if (['main', 'renderer', 'shared', 'tests', 'ui', 'domain-engine'].includes(n.n) || n.n.startsWith('shared-')) code.push(path); (n.c ?? []).forEach((c) => walkCode(c, `${path}/${c.n}`)) }
    walkCode(ROOT, ''); expect(code).toEqual([])
    expect(ROOT.c![0].c!.find((c) => c.n === 'full-control')!.c!.map((c) => c.n)).toEqual(['agentwork', 'slack', 'teams', 'whatsapp'])
  })

  it('the most famous fields come first in world-leaders, and the well-known names are where they should be', () => {
    const wl = ROOT.c!.find((c) => c.n === 'world-leaders')!
    expect(wl.c!.slice(0, 4).map((c) => c.n)).toEqual(['trending-leaders', 'famous-richest-people', 'indian-top-founders', 'tech-founders'])
    const root = join(ALL, 'world-leaders')
    for (const [field, person] of [['trending-leaders', 'elon-musk'], ['trending-leaders', 'jensen-huang'], ['famous-richest-people', 'bernard-arnault'], ['indian-top-founders', 'nandan-nilekani'], ['indian-top-founders', 'sanjeev-bikhchandani'], ['tech-founders', 'sam-altman'], ['tech-founders', 'elon-musk']]) expect(existsSync(join(root, field, person, 'person.json')), `${field}/${person}`).toBe(true)
  })
  it('the richest-people field stores no wealth figures', () => {
    for (const p of dirs(join(ALL, 'world-leaders/famous-richest-people'))) expect(readFileSync(join(ALL, 'world-leaders/famous-richest-people', p, 'person.json'), 'utf8')).not.toMatch(/\$\s?\d|billion|million|net worth/i)
  })
})

describe('every website of every domain is on the disk', () => {
  it('each domain folder has a websites.json with all its websites and their links', async () => {
    const { readFileSync, existsSync } = await import('node:fs')
    const { join } = await import('node:path')
    const files = currentFiles(); const rels = Object.keys(files).filter((f) => f.endsWith('/websites.json'))
    expect(rels).toHaveLength(101)
    const sites = rels.flatMap((r) => JSON.parse(files[r]) as Array<{ id: string; links: unknown[] }>)
    expect(new Set(sites.map((s) => s.id)).size).toBe(8380)
    for (const r of rels) { const ids = (JSON.parse(files[r]) as Array<{ id: string }>).map((s) => s.id); expect(new Set(ids).size, r).toBe(ids.length) }
    expect(sites.reduce((n, s) => n + s.links.length, 0)).toBe(68238)
    expect(existsSync(join(process.cwd(), rels[0]))).toBe(true); expect(readFileSync(join(process.cwd(), rels[0]), 'utf8')).toBe(files[rels[0]])
  }, 30000)
})
