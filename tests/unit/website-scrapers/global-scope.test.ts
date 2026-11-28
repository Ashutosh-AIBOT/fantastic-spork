import { describe, expect, it } from 'vitest'
import { createGlobalScope } from '../../../src/main/website-scrapers/scope'
import { registry } from '../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const mem = () => { const m = new Map<string, string>(); return { m, read: async (k: string) => m.get(k) ?? null, write: async (k: string, t: string) => { m.set(k, t) } } }
const first = registry.sites.find((s) => s.domain === 3)!

describe('global scope', () => {
  it('starts all off, switches a website on, and keeps it across a restart', async () => {
    const io = mem(); const a = await createGlobalScope(io)
    expect(a.on(first.id)).toBe(false); expect(a.anyOn()).toBe(false)
    await a.toggle(`s:${first.id}`, true)
    expect(a.on(first.id)).toBe(true)
    const b = await createGlobalScope(io)
    expect(b.on(first.id)).toBe(true); expect(b.view().domains[3].on).toBe(1)
  })
  it('a domain switch turns all its websites on; a bad key is refused', async () => {
    const a = await createGlobalScope(mem())
    const v = await a.toggle('d:003', true)
    expect(v.domains[3].on).toBe(v.domains[3].total)
    await expect(a.toggle('x', true)).rejects.toThrow()
  })
})

describe('a card\'s reading schedule', () => {
  const ids = registry.sites.filter((s) => s.domain === 3).slice(0, 3).map((s) => s.id)
  it('switches its websites on with one rule in one save, reports it, goes back to automatic, and switches off; all kept across a restart', async () => {
    const io = mem(); const a = await createGlobalScope(io)
    expect(a.schedule(ids)).toEqual({ on: 0, total: 3, times: 'auto' })
    await a.apply(ids, true, { timesPerDay: 2, windowStartHour: 6, windowEndHour: 22 })
    expect(a.schedule(ids)).toEqual({ on: 3, total: 3, times: 2 }); expect(ids.every((i) => a.on(i) && a.ruleOf(i).rule.timesPerDay === 2 && a.ruleOf(i).from === 'site')).toBe(true)
    expect((await createGlobalScope(io)).schedule(ids)).toEqual({ on: 3, total: 3, times: 2 })
    await a.apply([ids[0]], true, { timesPerDay: 3, windowStartHour: 6, windowEndHour: 22 }); expect(a.schedule(ids).times).toBe('mixed')
    await a.apply(ids, true, null); expect(a.schedule(ids)).toEqual({ on: 3, total: 3, times: 'auto' })
    await a.apply(ids, false, null); expect(a.schedule(ids).on).toBe(0)
    await expect(a.apply(['Bad Id!'], true, null)).rejects.toThrow('not a list of websites')
  })

  it('defaults weeklyDay to 0, persists valid updates, and rejects invalid weekdays', async () => {
    const io = mem()
    const a = await createGlobalScope(io)
    expect(a.weeklyDay()).toBe(0)
    await a.setWeeklyDay(3)
    expect(a.weeklyDay()).toBe(3)
    const b = await createGlobalScope(io)
    expect(b.weeklyDay()).toBe(3)
    await expect(b.setWeeklyDay(9)).rejects.toThrow()
    await expect(b.setWeeklyDay('x')).rejects.toThrow()
  })
})
