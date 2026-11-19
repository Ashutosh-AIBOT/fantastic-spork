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
