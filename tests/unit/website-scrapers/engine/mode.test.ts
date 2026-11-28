import { describe, expect, it } from 'vitest'
import {
  classOf,
  DAILY_CLASSES,
  modeOf,
  registry,
  type SiteClass
} from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

describe('Daily/Weekly mode of a website', () => {
  it('classifies sites by id prefix first, then domain number', () => {
    expect(classOf({ id: 'jb-acme', domain: 3000 })).toBe('jobs')
    expect(classOf({ id: 'ld-foo', domain: 3001 })).toBe('leads')
    expect(classOf({ id: 'tr-bar', domain: 3002 })).toBe('trending')
    expect(classOf({ id: 'cn-in', domain: 3003 })).toBe('country-news')
    expect(classOf({ id: 'es-conf', domain: 3004 })).toBe('events')
    expect(classOf({ id: 'mk-nifty', domain: 3005 })).toBe('market')
    expect(classOf({ id: 'wl-modi', domain: 1000 })).toBe('leaders')
    expect(classOf({ id: 'wc-tata', domain: 2000 })).toBe('companies')
    expect(classOf({ id: 'bbc-com', domain: 12 })).toBe('domains')
  })

  it('assigns weekly mode to domains, leaders, companies and daily to the rest', () => {
    expect(DAILY_CLASSES).toEqual(['jobs', 'leads', 'trending', 'country-news', 'events', 'market'])
    expect(modeOf({ id: 'jb-acme', domain: 3000 })).toBe('daily')
    expect(modeOf({ id: 'ld-foo', domain: 3001 })).toBe('daily')
    expect(modeOf({ id: 'tr-bar', domain: 3002 })).toBe('daily')
    expect(modeOf({ id: 'cn-in', domain: 3003 })).toBe('daily')
    expect(modeOf({ id: 'es-conf', domain: 3004 })).toBe('daily')
    expect(modeOf({ id: 'mk-nifty', domain: 3005 })).toBe('daily')
    expect(modeOf({ id: 'bbc-com', domain: 12 })).toBe('weekly')
    expect(modeOf({ id: 'wl-modi', domain: 1000 })).toBe('weekly')
    expect(modeOf({ id: 'wc-tata', domain: 2000 })).toBe('weekly')
  })

  it('partitions the entire real readable pool cleanly with no empty class', () => {
    const pool = registry.sites.filter(
      (s) => s.kind === 'source' && s.domain !== null && s.domain >= 0 && s.status !== 'blocked' && s.status !== 'tool'
    )
    const counts = new Map<SiteClass, number>()
    for (const site of pool) {
      const cls = classOf(site)
      counts.set(cls, (counts.get(cls) ?? 0) + 1)
    }
    const allClasses: SiteClass[] = ['jobs', 'leads', 'trending', 'country-news', 'events', 'market', 'domains', 'leaders', 'companies']
    let sum = 0
    for (const cls of allClasses) {
      const n = counts.get(cls) ?? 0
      expect(n, `class ${cls} must not be empty`).toBeGreaterThan(0)
      sum += n
    }
    expect(sum).toBe(pool.length)
  })
})
