import { describe, expect, it } from 'vitest'
import {
  defaultIntervalMinutes,
  describeInterval,
  effectiveIntervalMinutes,
  nearestAllowedInterval
} from '../../../src/shared/schedule-interval'

const direct = { engineMode: 'direct_api', platform: 'slack' }
const dom = { engineMode: 'browser_dom', platform: 'slack' }
const teams = { engineMode: 'browser_dom', platform: 'teams' }

describe('effectiveIntervalMinutes (F08)', () => {
  it('nothing chosen: engine defaults (direct 20 s, teams/whatsapp 30 s, browser 15 min)', () => {
    expect(effectiveIntervalMinutes({ ...direct })).toBe(0.333)
    expect(effectiveIntervalMinutes({ ...teams })).toBe(0.5)
    expect(effectiveIntervalMinutes({ engineMode: 'browser_dom', platform: 'whatsapp' })).toBe(0.5)
    expect(effectiveIntervalMinutes({ ...dom })).toBe(15)
    expect(defaultIntervalMinutes({})).toBe(0.333)
  })

  it('an EXPLICIT 15 minutes runs every 15 minutes on every engine (the bug)', () => {
    for (const s of [direct, dom, teams]) expect(effectiveIntervalMinutes({ ...s, scheduleIntervalMinutes: 15, scheduleIntervalExplicit: true }), JSON.stringify(s)).toBe(15)
  })

  it('old data (no explicit mark) that says 15 keeps the engine default, as before', () => {
    expect(effectiveIntervalMinutes({ ...direct, scheduleIntervalMinutes: 15 })).toBe(0.333)
    expect(effectiveIntervalMinutes({ ...teams, scheduleIntervalMinutes: 15 })).toBe(0.5)
    expect(effectiveIntervalMinutes({ ...dom, scheduleIntervalMinutes: 15 })).toBe(15)
  })

  it('any other stored interval is honoured with or without the mark', () => {
    for (const v of [0.05, 0.5, 1, 5, 10, 30, 60]) {
      expect(effectiveIntervalMinutes({ ...direct, scheduleIntervalMinutes: v })).toBe(v)
      expect(effectiveIntervalMinutes({ ...direct, scheduleIntervalMinutes: v, scheduleIntervalExplicit: true })).toBe(v)
    }
  })

  it('garbage falls back to the default instead of breaking the scheduler', () => {
    for (const v of [0, -1, NaN, null, undefined, Infinity as number]) {
      const got = effectiveIntervalMinutes({ ...direct, scheduleIntervalMinutes: v as number })
      expect(Number.isFinite(got) && got > 0, String(v)).toBe(true)
    }
    expect(effectiveIntervalMinutes({ ...direct, scheduleIntervalMinutes: 0, scheduleIntervalExplicit: true })).toBe(0.333)
  })
})

describe('helpers', () => {
  it('nearestAllowedInterval snaps to the offered values and rejects nonsense', () => {
    expect(nearestAllowedInterval(7)).toBe(5)
    expect(nearestAllowedInterval(12)).toBe(10)
    expect(nearestAllowedInterval(20)).toBe(15)
    expect(nearestAllowedInterval(0.3)).toBe(0.333)
    expect(nearestAllowedInterval(0)).toBeNull()
    expect(nearestAllowedInterval(NaN)).toBeNull()
  })

  it('describeInterval reads naturally', () => {
    expect(describeInterval(0.333)).toBe('20 seconds')
    expect(describeInterval(0.05)).toBe('3 seconds')
    expect(describeInterval(1)).toBe('1 minute')
    expect(describeInterval(15)).toBe('15 minutes')
    expect(describeInterval(60)).toBe('1 hour')
  })
})
