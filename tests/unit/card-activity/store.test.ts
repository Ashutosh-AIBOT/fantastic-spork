import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CardActivityStore, cardFolder, cleanEvent } from '../../../src/main/card-activity/store'

let dir = ''
let now = Date.parse('2026-11-26T10:00:00Z')
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'activity-')); now = Date.parse('2026-11-26T10:00:00Z') })
afterEach(() => rmSync(dir, { recursive: true, force: true }))
const store = (o: { maxDayBytes?: number } = {}): CardActivityStore => new CardActivityStore(dir, { now: () => now, ...o })
const ev = (over: Record<string, unknown> = {}): Record<string, unknown> => ({ t: now, kind: 'click', cardId: 'vp-ashutosh-card-freelance-1', level: 'L12', target: { testId: 'save', text: 'Save' }, x: 10.4, y: 20.6, ...over })

describe('card activity store', () => {
  it('writes one file per card per day and reads it back, newest last', () => {
    const s = store()
    expect(s.append([ev(), ev({ kind: 'dwell' }), ev({ cardId: 'L6:earth', level: 'L6' })])).toBe(3)
    now += 86_400_000
    s.append([ev({ t: now, kind: 'dblclick' })])
    expect(readdirSync(join(dir, 'vp-ashutosh-card-freelance-1')).sort()).toEqual(['2026-11-26.jsonl', '2026-11-27.jsonl'])
    expect(s.read({ cardId: 'vp-ashutosh-card-freelance-1' }).map((e) => e.kind)).toEqual(['click', 'dwell', 'dblclick'])
    expect(s.read({ cardId: 'vp-ashutosh-card-freelance-1', day: '2026-11-26', kinds: ['dwell'] })).toHaveLength(1)
    expect(s.read({ cardId: 'vp-ashutosh-card-freelance-1' })[0]).toMatchObject({ x: 10, y: 21, target: { testId: 'save', text: 'Save' } })
    expect(s.cards().map((c) => [c.cardId, c.events, c.days.length])).toEqual([['vp-ashutosh-card-freelance-1', 3, 2], ['L6:earth', 1, 1]])
  })

  it('drops invalid events and unknown fields, and masks credentials', () => {
    const s = store()
    const gh = 'ghp_' + 'Q'.repeat(36)
    expect(s.append([ev({ kind: 'hack' }), ev({ level: 'L99' }), ev({ cardId: '' }), null, 5, ev({ detail: `asked: use ${gh}`, secretField: 'x' })])).toBe(1)
    const line = readFileSync(join(dir, 'vp-ashutosh-card-freelance-1', '2026-11-26.jsonl'), 'utf8')
    expect(line).not.toContain(gh)
    expect(line).not.toContain('secretField')
    expect(cleanEvent(ev({ t: 0 }), now)?.t).toBe(now) // a clock far off is replaced by now
  })

  it('never lets a card id escape its folder', () => {
    expect(cardFolder('../../etc/passwd')).toBe('.._.._etc_passwd')
    expect(cardFolder('..')).toBe('_')
    expect(cardFolder('L3:Milky Way')).toBe('L3_Milky_Way')
    store().append([ev({ cardId: '../../outside' })])
    expect(existsSync(join(dir, '..', 'outside'))).toBe(false)
    expect(readdirSync(dir)).toEqual(['.._.._outside'])
  })

  it('never returns another card\'s events, even when two different card ids sanitize to the same on-disk folder', () => {
    // cardFolder('L3:Milky Way') === cardFolder('L3_Milky_Way') === 'L3_Milky_Way': both sanitize ':' and '_' the same way.
    expect(cardFolder('L3:Milky Way')).toBe(cardFolder('L3_Milky_Way'))
    const s = store()
    s.append([ev({ cardId: 'L3:Milky Way', level: 'L3', kind: 'click' })])
    s.append([ev({ cardId: 'L3_Milky_Way', level: 'L3', kind: 'dwell' })])
    expect(s.read({ cardId: 'L3:Milky Way' }).map((e) => e.kind)).toEqual(['click'])
    expect(s.read({ cardId: 'L3_Milky_Way' }).map((e) => e.kind)).toEqual(['dwell'])
  })

  it('caps a card day and writes one marker instead of the rest', () => {
    const s = store({ maxDayBytes: 600 })
    for (let i = 0; i < 10; i++) s.append([ev({ detail: 'x'.repeat(100) })])
    const lines = readFileSync(join(dir, 'vp-ashutosh-card-freelance-1', '2026-11-26.jsonl'), 'utf8').trim().split('\n')
    expect(lines.at(-1)).toContain('daily activity cap reached')
    expect(lines.filter((l) => l.includes('cap reached'))).toHaveLength(1)
  })

  it('keeps 30 days and removes empty card folders', () => {
    const s = store()
    s.append([ev({ cardId: 'old-card' })])
    now += 31 * 86_400_000
    s.append([ev({ t: now })])
    expect(s.purge()).toBe(1)
    expect(existsSync(join(dir, 'old-card'))).toBe(false)
    expect(s.read({ cardId: 'vp-ashutosh-card-freelance-1' })).toHaveLength(1)
  })
})
