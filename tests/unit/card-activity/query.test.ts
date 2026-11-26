import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { CardActivityStore, exportCombined, logAgentChatActivity, readCombined } from '../../../src/main/card-activity'

const dirs: string[] = []
function tempRoot(): string {
  const d = mkdtempSync(join(tmpdir(), 'card-activity-query-'))
  dirs.push(d)
  return d
}
afterEach(() => { while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true }) })

describe('readCombined & exportCombined', () => {
  it('merges per-card day files in time order, filters by level/cardIds/date/limit, exports CSV, and isolates ../', () => {
    const root = tempRoot()
    const d1 = Date.parse('2026-11-25T10:00:00Z')
    const d2 = Date.parse('2026-11-26T10:00:00Z')
    const s = new CardActivityStore(root, { now: () => d2 })

    s.append([
      { t: d1 + 1000, kind: 'click', cardId: 'vp-a', level: 'L12', target: { label: 'Save, "Now"' } },
      { t: d1 + 2000, kind: 'open', cardId: 'L6:earth', level: 'L6', detail: 'earth' },
      { t: d2 + 1000, kind: 'agent', cardId: 'vp-b', level: 'L12', detail: 'Q: hi | A: hello' },
      { t: d2 + 3000, kind: 'click', cardId: 'vp-a', level: 'L12', detail: 'newest' }
    ])

    // Disk layout unchanged: separate folder per card, separate day files
    expect(existsSync(join(root, 'vp-a', '2026-11-25.jsonl'))).toBe(true)
    expect(existsSync(join(root, 'vp-a', '2026-11-26.jsonl'))).toBe(true)
    expect(existsSync(join(root, 'L6_earth', '2026-11-25.jsonl'))).toBe(true)

    // Combined by level L12 returns only L12 in time order
    const l12 = readCombined(root, { levels: ['L12'] })
    expect(l12.map((e) => [e.cardId, e.t])).toEqual([
      ['vp-a', d1 + 1000],
      ['vp-b', d2 + 1000],
      ['vp-a', d2 + 3000]
    ])

    // Explicit card list mixes levels
    const mix = readCombined(root, { cardIds: ['L6:earth', 'vp-b'] })
    expect(mix.map((e) => e.cardId)).toEqual(['L6:earth', 'vp-b'])

    // Date range is inclusive
    const day1 = readCombined(root, { from: '2026-11-25', to: '2026-11-25' })
    expect(day1.map((e) => e.cardId)).toEqual(['vp-a', 'L6:earth'])

    // Limit keeps newest
    const limited = readCombined(root, { levels: ['L12'], limit: 2 })
    expect(limited.map((e) => e.detail ?? e.target?.label)).toEqual(['Q: hi | A: hello', 'newest'])

    // Traversal cardId never leaks
    expect(readCombined(root, { cardIds: ['../etc/passwd'] })).toEqual([])
    expect(readdirSync(root).every((d) => !d.includes('..'))).toBe(true)

    // CSV round-trips properly with quoting
    const csv = exportCombined(root, { levels: ['L12'] }, 'csv')
    const lines = csv.split('\n')
    expect(lines[0]).toBe('time_local,time_utc,skew_ms,path,level,card,kind,method,outcome,duration_ms,error,detail')
    expect(lines[1]).toContain('"Save, ""Now"""')
    expect(lines.length).toBe(4)
  })

  it('logs parent-to-child agent questions on BOTH cards with masked details', () => {
    const root = tempRoot()
    const store = new CardActivityStore(root)
    logAgentChatActivity({
      cardId: 'vp-child',
      level: 'L12',
      question: 'Status?',
      answer: 'Token ghp_secret1234567890abcdef1234567890',
      parentCard: { cardId: 'vp-ashutosh-card-profilehome', level: 'L11', label: 'Profile Home' }
    }, store)
    const parentEvs = store.read({ cardId: 'vp-ashutosh-card-profilehome', kinds: ['agent'] })
    const childEvs = store.read({ cardId: 'vp-child', kinds: ['agent'] })
    expect(parentEvs.length).toBe(1)
    expect(childEvs.length).toBe(1)
    expect(childEvs[0]!.detail).toContain('from Profile Home')
    expect(childEvs[0]!.detail).not.toContain('ghp_secret')
  })
})
