import { describe, expect, it } from 'vitest'
import { buildPassList, buildReport, renderMarkdown } from '../../../scripts/lib/scraping-report.mjs'

describe('scraping-report lib', () => {
  it('computes per-collection report from multi-round results and stillFailing', () => {
    const rounds = {
      1: [
        { id: 'site-a', health: 'error', count: 0, reason: 'HTTP 500' },
        { id: 'site-b', health: 'blocked', count: 0, reason: 'The site answered 403.' },
        { id: 'site-c', health: 'healthy', count: 12, reason: '' }
      ],
      2: [
        { id: 'site-a', health: 'healthy', count: 5, reason: '' },
        { id: 'site-b', health: 'blocked', count: 0, reason: 'robots.txt is unavailable' },
        { id: 'site-c', health: 'error', count: 0, reason: 'timeout' }
      ],
      3: [
        { id: 'site-a', health: 'error', count: 0, reason: 'timeout' },
        { id: 'site-b', health: 'blocked', count: 0, reason: 'The site answered 403.' },
        { id: 'site-c', health: 'healthy', count: 8, reason: '' }
      ]
    }

    const r = buildReport(rounds)
    expect(r.total).toBe(3)
    expect(r.reading).toBe(1) // site-c in round 3
    expect(r.blocked).toBe(1) // site-b in round 3
    expect(r.failed).toBe(1) // site-a in round 3
    // site-a succeeded in round 2, so NOT in stillFailing; site-b failed all 3 rounds
    expect(r.stillFailing).toEqual(['site-b'])
    expect(r.byReason['The site answered 403.']).toBe(1)

    const md = renderMarkdown('jobs', r)
    expect(md).toContain('jobs')
    expect(md).toContain('The site answered 403.')
    expect(md).toContain('site-b')
  })

  it('buildPassList returns only sites whose last round read >= 1 item with healthy/degraded', () => {
    const rounds = {
      1: [
        { id: 'site-a', health: 'error', count: 0, reason: 'err' },
        { id: 'site-b', health: 'healthy', count: 4, reason: '' }
      ],
      2: [
        { id: 'site-a', health: 'degraded', count: 2, reason: '' },
        { id: 'site-b', health: 'error', count: 0, reason: 'err' }
      ]
    }
    expect(buildPassList(rounds)).toEqual(['site-a'])
  })
})
