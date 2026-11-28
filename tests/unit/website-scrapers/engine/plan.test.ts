import { describe, expect, it } from 'vitest'
import {
  isOverdue,
  isWeeklyOverdue,
  nextRunAfter,
  nextWeeklyRunAfter,
  runTimes,
  type WeeklySchedule
} from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const sched = { timesPerDay: 3, windowStartHour: 6, windowEndHour: 22 }
const day = new Date(2026, 10, 18)

describe('run plan', () => {
  it('spreads the runs over the window, in order, inside the window', () => {
    const t = runTimes('arxiv-org', sched, day)
    expect(t).toHaveLength(3)
    expect([...t].sort((a, b) => a - b)).toEqual(t)
    const start = new Date(2026, 10, 18, 6).getTime(); const end = new Date(2026, 10, 18, 22).getTime()
    for (const x of t) { expect(x).toBeGreaterThanOrEqual(start); expect(x).toBeLessThan(end) }
  })
  it('keeps a site at the same time every day and gives different sites different times', () => {
    expect(runTimes('a', sched, day)).toEqual(runTimes('a', sched, day))
    expect(runTimes('a', sched, day)).not.toEqual(runTimes('b', sched, day))
  })
  it('clamps the number of runs to 1..24', () => {
    expect(runTimes('x', { ...sched, timesPerDay: 1 }, day)).toHaveLength(1)
    expect(runTimes('x', { ...sched, timesPerDay: 50 }, day)).toHaveLength(24)
  })
  it('finds the next run, rolling into tomorrow after the last one', () => {
    const t = runTimes('x', sched, day)
    expect(nextRunAfter('x', sched, t[0]!)).toBe(t[1])
    expect(nextRunAfter('x', sched, t[2]!)).toBeGreaterThan(t[2]!)
    expect(nextRunAfter('x', sched, t[2]!) - t[2]!).toBeLessThan(86_400_000 + 1)
  })
  it('only a site that has run before and is overdue catches up; a never-run site waits for its slot', () => {
    const now = new Date(2026, 10, 18, 12).getTime()
    expect(isOverdue(null, sched, now)).toBe(false)
    expect(isOverdue(now - 3_600_000, sched, now)).toBe(false)
    expect(isOverdue(now - 20 * 3_600_000, sched, now)).toBe(true)
  })
})

describe('weekly plan', () => {
  const ws: WeeklySchedule = { weekday: 0, windowStartHour: 6, windowEndHour: 22 }
  const DAY = 86_400_000

  it('places 20 site ids on the target weekday inside the window with distinct slots', () => {
    const now = new Date(2026, 2, 18, 12).getTime()
    const slots = Array.from({ length: 20 }, (_, i) => nextWeeklyRunAfter(`site-${i}`, ws, now))
    for (const t of slots) {
      const d = new Date(t)
      expect(d.getDay()).toBe(0)
      expect(d.getHours()).toBeGreaterThanOrEqual(6)
      expect(d.getHours()).toBeLessThan(22)
    }
    expect(new Set(slots).size).toBeGreaterThanOrEqual(15)
  })

  it('steps by 7 calendar days for consecutive weeks and is stable across a DST change', () => {
    const beforeDst = new Date(2026, 2, 22, 5).getTime() // Sunday March 22, 2026
    const first = nextWeeklyRunAfter('arxiv-org', ws, beforeDst)
    const second = nextWeeklyRunAfter('arxiv-org', ws, first + 1000)
    const d1 = new Date(first)
    const d2 = new Date(second)
    expect(d2.getFullYear()).toBe(2026)
    expect(d2.getMonth()).toBe(2)
    expect(d2.getDate()).toBe(29) // Last Sunday of March 2026 (DST in Europe/Berlin)
    expect(d2.getHours()).toBe(d1.getHours())
    expect(d2.getMinutes()).toBe(d1.getMinutes())
  })

  it('overdue weekly catch-up', () => {
    const now = new Date(2026, 10, 18, 12).getTime()
    expect(isWeeklyOverdue(null, ws, now)).toBe(false)
    expect(isWeeklyOverdue(now - 8 * DAY, ws, now)).toBe(true)
    expect(isWeeklyOverdue(now - 2 * DAY, ws, now)).toBe(false)
  })
})
