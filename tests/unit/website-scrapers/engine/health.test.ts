import { describe, expect, it } from 'vitest'
import { deriveHealth, type RunRecord } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const r = (over: Partial<RunRecord> = {}): RunRecord => ({ at: 1, outcome: 'ok', rung: 'feed', items: 5, newItems: 1, durationMs: 9, ...over })

describe('deriveHealth', () => {
  it('not run yet is degraded, with the reason', () => expect(deriveHealth([])).toEqual({ health: 'degraded', reason: 'Not run yet' }))
  it('items from a feed or API are healthy', () => { expect(deriveHealth([r()]).health).toBe('healthy'); expect(deriveHealth([r({ rung: 'api' })]).health).toBe('healthy') })
  it('a fallback rung is degraded', () => expect(deriveHealth([r({ rung: 'listing' })])).toEqual({ health: 'degraded', reason: 'Read through the listing fallback' }))
  it('a refusal is blocked and keeps the real reason', () => expect(deriveHealth([r({ outcome: 'blocked', items: 0, rung: null, reason: 'robots.txt Disallow: /' })])).toEqual({ health: 'blocked', reason: 'robots.txt Disallow: /' }))
  it('one bad run is degraded, three bad runs in a row are broken', () => {
    const bad = r({ outcome: 'empty', items: 0, rung: null })
    expect(deriveHealth([bad, r()]).health).toBe('degraded')
    expect(deriveHealth([bad, bad, bad]).health).toBe('broken')
    expect(deriveHealth([bad, bad, r()]).health).toBe('degraded')
  })
})
