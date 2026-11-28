import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { registry } from '../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const ROOT = process.cwd()

describe('site substitutes and retired lists', () => {
  it('validates site-substitutes.json has real ids, no self-maps, and no loops', () => {
    const subs = JSON.parse(readFileSync(join(ROOT, 'scripts/data/site-substitutes.json'), 'utf8')) as Record<string, string>
    const ids = new Set(registry.sites.map((s) => s.id))

    for (const [k, v] of Object.entries(subs)) {
      expect(ids.has(k), `unknown substitute key ${k}`).toBe(true)
      expect(ids.has(v), `unknown substitute target ${v}`).toBe(true)
      expect(v).not.toBe(k)

      const seen = new Set<string>([k])
      let cur: string | undefined = v
      while (cur) {
        expect(seen.has(cur), `loop detected at ${cur}`).toBe(false)
        seen.add(cur)
        cur = subs[cur]
      }
    }
  })

  it('ensures no retired id is in the readable pool or websites.json pool', () => {
    const retired = JSON.parse(readFileSync(join(ROOT, 'scripts/data/site-retired.json'), 'utf8')) as Record<string, { reason: string; rounds: number[]; at: string }>
    const retiredIds = new Set(Object.keys(retired))
    const pool = registry.sites.filter(
      (s) => s.kind === 'source' && s.domain !== null && s.domain >= 0 && s.status !== 'blocked' && s.status !== 'tool'
    )
    for (const s of pool) {
      expect(retiredIds.has(s.id), `retired site ${s.id} still in pool`).toBe(false)
    }

    const raw = JSON.parse(readFileSync(join(ROOT, 'src/All-Scrapping/tester-website-scrapers/shared-website-scraper/websites.json'), 'utf8')) as {
      sites: Array<{ id: string; kind: string; domain: number | null; status: string }>
    }
    for (const s of raw.sites) {
      if (s.kind === 'source' && s.domain !== null && s.domain >= 0 && s.status !== 'blocked' && s.status !== 'tool') {
        expect(retiredIds.has(s.id), `retired site ${s.id} still active in websites.json`).toBe(false)
      }
    }
  })
})
