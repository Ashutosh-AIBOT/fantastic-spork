import { describe, expect, it } from 'vitest'
import { createScrapingHandlers } from '../../../src/main/collections/scraping-handlers'

function setup() {
  let project: any = { id: 'p1', name: 'A', powers: {} }
  const store: any = { listProjects: async () => [project], upsertProject: async ({ project: p }: any) => { project = p; return p } }
  return { h: createScrapingHandlers(store, () => undefined), get: () => project }
}

describe('scraping handlers', () => {
  it('starts all off, and a group switch turns its domains on and records the domain powers', async () => {
    const { h, get } = setup()
    const first: any = await h.view('p1')
    expect(first.value.groups[6].on).toBe(0)
    const r: any = await h.toggle({ projectId: 'p1', key: 'g:06', on: true })
    expect(r.value.groups[6].on).toBe(r.value.groups[6].total)
    expect(get().powers['domain-031'].enabled).toBe(true)
    expect(get().scraping.overrides).toEqual({ 'g:06': 'on' })
  })
  it('a domain lists every row of its sources as its own item with its own switch (Physics: 824), each channel or page separately, and a row switches alone', async () => {
    const { h } = setup()
    const physics: any = await h.sites({ projectId: 'p1', domain: 3 })
    expect(physics.value).toHaveLength(824)
    expect(physics.value.every((s: any) => s.key === `r:${s.id}` && s.url && s.section)).toBe(true)
    const one = physics.value[10]
    await h.toggle({ projectId: 'p1', key: one.key, on: true })
    const after: any = await h.sites({ projectId: 'p1', domain: 3 })
    expect(after.value.filter((s: any) => s.on).map((s: any) => s.id)).toEqual([one.id])
    const view: any = await h.view('p1'); expect(view.value.domains[3]).toEqual({ on: 1, total: 824 })
  })
  it('rows of one website (a platform with many channels) are separate items', async () => {
    const { h } = setup()
    const astronomy: any = await h.sites({ projectId: 'p1', domain: 1 })
    const youtube = astronomy.value.filter((s: any) => s.host === 'youtube-com')
    expect(youtube.length).toBeGreaterThan(5); expect(new Set(youtube.map((s: any) => s.id)).size).toBe(youtube.length)
  })
  it('one website off keeps the domain power on; all its sites off switches it off', async () => {
    const { h, get } = setup()
    const sites: any = await h.sites({ projectId: 'p1', domain: 31 })
    await h.toggle({ projectId: 'p1', key: 'd:031', on: true })
    await h.toggle({ projectId: 'p1', key: sites.value[0].key, on: false })
    expect(get().powers['domain-031'].enabled).toBe(true)
    const after: any = await h.sites({ projectId: 'p1', domain: 31 })
    expect(after.value[0].on).toBe(false); expect(after.value[1].on).toBe(true)
    await h.toggle({ projectId: 'p1', key: 'd:031', on: false })
    expect(get().powers['domain-031'].enabled).toBe(false)
  })
  it('refuses a key that is not a group, domain or website', async () => {
    const { h } = setup()
    expect(((await h.toggle({ projectId: 'p1', key: 'x:1', on: true })) as any).ok).toBe(false)
    expect(((await h.toggle({ projectId: 'nope', key: 'g:01', on: true })) as any).ok).toBe(false)
  })
})
