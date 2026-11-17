import { describe, expect, it } from 'vitest'
import { HubStore, emptyHubData, type HubData, type HubPersist } from '../../../src/hubs'
import { createHubsHandlers } from '../../../src/main/hubs/handlers'
import { TraceBuffer, withTrace } from '../../../src/shared/trace'

const card = (id: string, companyId: string, profileId = 'p1', name = id) => ({ id, name, companyId, profileId, sources: [], powers: {} }) as never

function setup(projects: unknown[], firstCompanyId?: string) {
  const m: HubPersist & { data: HubData } = { data: emptyHubData(), load: async () => structuredClone(m.data), save: async (d) => { m.data = structuredClone(d) } }
  const buffer = new TraceBuffer()
  let n = 0
  const store = new HubStore(m, () => `h${++n}`)
  const h = createHubsHandlers({
    store,
    listProjects: async () => projects as never,
    profileName: async (id) => `Profile ${id}`,
    firstCompanyId: async () => firstCompanyId,
    trace: buffer,
    traceRun: (options, fn) => withTrace(options, () => fn(), { sink: (e) => buffer.add(e) })
  })
  return { h, buffer, m }
}
const val = <T>(r: { ok: boolean } & Record<string, unknown>): T => { if (!r.ok) throw new Error(String(r.error)); return r.value as T }

describe('hub handlers', () => {
  const cards = [card('c1', 'co-a', 'p1', 'Alpha'), card('c2', 'co-a', 'p2', 'Beta'), card('x1', 'co-b', 'p9', 'Other')]

  it('lists only cards of the working space as candidates', async () => {
    const { h } = setup(cards)
    const c = val<Array<{ cardId: string; profileName: string }>>(await h.candidates({ companyId: 'co-a' }))
    expect(c.map((x) => x.cardId)).toEqual(['c1', 'c2'])
    expect(c[1].profileName).toBe('Profile p2')
  })
  it('an older card without a working space counts as the first working space', async () => {
    const legacy = { id: 'old', name: 'Old', profileId: 'p1', sources: [], powers: {} } as never
    const { h } = setup([legacy, ...cards], 'co-a')
    const c = val<Array<{ cardId: string }>>(await h.candidates({ companyId: 'co-a' }))
    expect(c.map((x) => x.cardId)).toEqual(['old', 'c1', 'c2'])
    expect(val<Array<{ cardId: string }>>(await h.candidates({ companyId: 'co-b' })).map((x) => x.cardId)).toEqual(['x1'])
    const hub = val<{ memberCardIds: string[] }>(await h.create({ companyId: 'co-a', name: 'L', cardIds: ['old'] }))
    expect(hub.memberCardIds).toEqual(['old'])
  })
  it('creates a hub with cards of two profiles, and refuses a card of another working space (traced as denied)', async () => {
    const { h, buffer } = setup(cards)
    const hub = val<{ id: string; memberCardIds: string[] }>(await h.create({ companyId: 'co-a', name: 'Launch', cardIds: ['c1', 'c2'] }))
    expect(hub.memberCardIds).toEqual(['c1', 'c2'])
    const bad = await h.create({ companyId: 'co-a', name: 'Bad', cardIds: ['x1'] })
    expect(bad.ok).toBe(false)
    const created = val<{ id: string }>(await h.create({ companyId: 'co-a', name: 'Again', cardIds: ['c1'] }))
    expect(buffer.read('co-a', `hub:${created.id}`).map((e) => e.event)).toEqual(['hub.create'])
    const events = buffer.read('co-a', 'global')
    expect(events.map((e) => `${e.event}:${e.outcome}`)).toContain('hub.create:ok')
    expect(events.map((e) => `${e.event}:${e.outcome}`)).toContain('hub.create:denied')
  })
  it('grants and revokes, shows the level on the member, and keeps one event per call in the hub trace', async () => {
    const { h } = setup(cards)
    const hub = val<{ id: string }>(await h.create({ companyId: 'co-a', name: 'L', cardIds: ['c1', 'c2'] }))
    let v = val<{ members: Array<{ cardId: string; grant: string | null }> }>(await h.setGrant({ hubId: hub.id, cardId: 'c1', level: 'ask' }))
    expect(v.members.find((m) => m.cardId === 'c1')?.grant).toBe('ask')
    expect(v.members.find((m) => m.cardId === 'c2')?.grant).toBeNull()
    v = val(await h.setGrant({ hubId: hub.id, cardId: 'c1', level: null }))
    expect(v.members.find((m) => m.cardId === 'c1')?.grant).toBeNull()
    const act = val<Array<{ event: string }>>(await h.activity(hub.id))
    expect(act.map((e) => e.event)).toEqual(['hub.create', 'hub.grant', 'hub.revoke'])
  })
  it('refuses a grant for a card that is not a member', async () => {
    const { h } = setup(cards)
    const hub = val<{ id: string }>(await h.create({ companyId: 'co-a', name: 'L', cardIds: ['c1'] }))
    expect((await h.setGrant({ hubId: hub.id, cardId: 'c2', level: 'read' })).ok).toBe(false)
  })
  it('removing a member drops its grant; a deleted card shows as removed', async () => {
    const projects = [...cards]
    const { h } = setup(projects)
    const hub = val<{ id: string }>(await h.create({ companyId: 'co-a', name: 'L', cardIds: ['c1', 'c2'] }))
    await h.setGrant({ hubId: hub.id, cardId: 'c1', level: 'act' })
    const v = val<{ members: Array<{ cardId: string }> }>(await h.removeMember({ hubId: hub.id, cardId: 'c1' }))
    expect(v.members.map((m) => m.cardId)).toEqual(['c2'])
    projects.splice(projects.findIndex((p) => (p as { id: string }).id === 'c2'), 1)
    const v2 = val<{ members: Array<{ present: boolean; cardName: string }> }>(await h.view(hub.id))
    expect(v2.members[0]).toMatchObject({ present: false, cardName: 'Card removed' })
  })
  it('deletes a hub and reports a missing one plainly', async () => {
    const { h } = setup(cards)
    const hub = val<{ id: string }>(await h.create({ companyId: 'co-a', name: 'L', cardIds: [] }))
    expect(val(await h.delete(hub.id))).toBe(true)
    const r = await h.view(hub.id)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toMatch(/no longer exists/)
  })
})
