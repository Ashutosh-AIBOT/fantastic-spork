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
  it('a domain lists every website that has links in it, as its own websites.json does (Physics: 116 websites, 154 links), and a shared website shows in each of its domains', async () => {
    const { h } = setup()
    const physics: any = await h.sites({ projectId: 'p1', domain: 3 })
    expect(physics.value).toHaveLength(116)
    expect(physics.value.reduce((n: number, s: any) => n + s.links, 0)).toBe(154)
    const astronomy: any = await h.sites({ projectId: 'p1', domain: 1 })
    const shared = physics.value.find((s: any) => astronomy.value.some((a: any) => a.id === s.id))
    expect(shared).toBeTruthy()
    await h.toggle({ projectId: 'p1', key: `s:${shared.id}`, on: true })
    for (const d of [1, 3]) expect(((await h.sites({ projectId: 'p1', domain: d })) as any).value.find((s: any) => s.id === shared.id).on).toBe(true)
  })
  it('one website off keeps the domain power on; all its sites off switches it off', async () => {
    const { h, get } = setup()
    const sites: any = await h.sites({ projectId: 'p1', domain: 31 })
    await h.toggle({ projectId: 'p1', key: 'd:031', on: true })
    await h.toggle({ projectId: 'p1', key: `s:${sites.value[0].id}`, on: false })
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
