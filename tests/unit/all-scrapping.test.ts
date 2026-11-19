// @vitest-environment node
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { currentFiles, slug } from '../../scripts/gen-all-scrapping.mjs'
import { DOMAINS, WORLD_LEADERS } from '../../src/All-Scrapping/catalog.generated'
import { CATALOG_POWERS } from '../../src/shared/powers'

const ALL = join(__dirname, '../../src/All-Scrapping')
const dirs = (d: string): string[] => readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()
const json = <T>(p: string): T => JSON.parse(readFileSync(p, 'utf8')) as T

describe('generated folders are in step with their sources', () => {
  it('every file the generator owns exists with exactly its content (run node scripts/gen-all-scrapping.mjs)', () => {
    const files = currentFiles(); const stale: string[] = []
    for (const [rel, content] of Object.entries(files)) { const p = join(__dirname, '../..', rel); if (!existsSync(p) || readFileSync(p, 'utf8') !== content) stale.push(rel) }
    expect(stale.slice(0, 5)).toEqual([])
    expect(Object.keys(files).length).toBe(1448)
  })
  it('slug makes safe, short folder names', () => {
    expect(slug('Space exploration and aerospace')).toBe('space-exploration-and-aerospace')
    expect(slug('Jürgen Schmidhuber')).toBe('jurgen-schmidhuber'); expect(slug('S. S. Rajamouli')).toBe('s-s-rajamouli'); expect(slug('A & B')).toBe('a-and-b'); expect(slug('???')).toBe('item')
    expect(slug('x'.repeat(80)).length).toBe(40)
  })
})

describe('the 100 domains', () => {
  const root = join(ALL, 'domains-scrapper/domains'); const folders = dirs(root)
  it('has 100 folders numbered 001 to 100, each with its card and a doc', () => {
    expect(folders).toHaveLength(100)
    folders.forEach((f, i) => {
      expect(f.startsWith(String(i + 1).padStart(3, '0') + '-'), f).toBe(true)
      expect(existsSync(join(root, f, 'AGENTS.md')), f).toBe(true)
      expect(json<{ n: number }>(join(root, f, 'domain.json')).n).toBe(i + 1)
    })
  })
  it('the catalog and the powers list the same 100', () => {
    expect(DOMAINS).toHaveLength(100); expect(CATALOG_POWERS.filter((p) => p.group === 'domains')).toHaveLength(100)
    expect(new Set(DOMAINS.map((d) => d.id)).size).toBe(100)
  })
})

describe('world leaders', () => {
  const root = join(ALL, 'world-leaders'); const fields = dirs(root)
  it('has 20 fields, each with 20 to 50 people folders', () => {
    expect(fields).toHaveLength(20)
    for (const f of fields) { const n = dirs(join(root, f)).length; expect(n, f).toBeGreaterThanOrEqual(20); expect(n, f).toBeLessThanOrEqual(50) }
    expect(fields).toEqual(expect.arrayContaining(['ai-leaders', 'biology-researchers', 'top-doctors', 'top-scientists', 'tech-founders']))
  })
  it('every person folder has a doc and a public card with only name, role, country and field (no money, nothing private)', () => {
    for (const f of fields) for (const p of dirs(join(root, f))) {
      expect(existsSync(join(root, f, p, 'AGENTS.md')), `${f}/${p}`).toBe(true)
      const card = json<Record<string, string>>(join(root, f, p, 'person.json'))
      expect(Object.keys(card).sort(), `${f}/${p}`).toEqual(['country', 'field', 'name', 'role'])
      expect(card.field).toBe(f); expect(card.name.length).toBeGreaterThan(2); expect(card.role.length).toBeGreaterThan(3)
    }
  })
  it('known people are where they should be, and the catalog matches the folders', () => {
    expect(existsSync(join(root, 'tech-founders/elon-musk/person.json'))).toBe(true); expect(existsSync(join(root, 'ai-leaders/geoffrey-hinton/person.json'))).toBe(true)
    expect(WORLD_LEADERS).toHaveLength(20)
    for (const f of WORLD_LEADERS) expect(f.people.length, f.key).toBe(dirs(join(root, f.key)).length)
  })
})
