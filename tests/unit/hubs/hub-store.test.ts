import { describe, expect, it } from 'vitest'
import { CompanyWallError, HubStore, emptyHubData, type HubData, type HubPersist } from '../../../src/hubs'

function memory(): HubPersist & { data: HubData } {
  const m = { data: emptyHubData(), load: async () => structuredClone(m.data), save: async (d: HubData) => { m.data = structuredClone(d) } }
  return m
}
const card = (id: string, companyId = 'co-a') => ({ id, companyId, profileId: 'p' })

describe('HubStore', () => {
  it('creates, lists per working space, and keeps the working space wall', async () => {
    const p = memory(); let n = 0
    const s = new HubStore(p, () => `h${++n}`)
    const hub = await s.create({ companyId: 'co-a', name: 'Launch', createdBy: 'p', cards: [card('c1')] })
    await s.create({ companyId: 'co-b', name: 'Other', createdBy: 'p', cards: [] })
    expect((await s.listHubs('co-a')).map((h) => h.id)).toEqual([hub.id])
    await expect(s.add(hub.id, card('c2', 'co-b'))).rejects.toThrow(CompanyWallError)
    expect((await s.add(hub.id, card('c2'))).memberCardIds).toEqual(['c1', 'c2'])
  })
  it('grants, revokes and cleans up on member removal and hub deletion', async () => {
    const p = memory()
    const s = new HubStore(p, () => 'h1')
    await s.create({ companyId: 'co-a', name: 'L', createdBy: 'p', cards: [card('c1'), card('c2')] })
    await s.setGrant('h1', 'c1', 'ask', 'p')
    await s.setGrant('h1', 'c2', 'read', 'p')
    expect((await s.grantsOf('h1')).filter((g) => !g.revokedAt)).toHaveLength(2)
    await s.setGrant('h1', 'c2', null, 'p')
    expect((await s.grantsOf('h1')).find((g) => g.cardId === 'c2')?.revokedAt).toBeTruthy()
    await s.remove('h1', 'c1')
    expect((await s.grantsOf('h1')).some((g) => g.cardId === 'c1')).toBe(false)
    await s.deleteHub('h1')
    expect(p.data).toEqual(emptyHubData())
  })
  it('serialises writes so two quick changes both land', async () => {
    const p = memory(); let n = 0
    const s = new HubStore(p, () => `h${++n}`)
    await Promise.all([1, 2, 3].map((i) => s.create({ companyId: 'co-a', name: `H${i}`, createdBy: 'p', cards: [] })))
    expect(p.data.hubs).toHaveLength(3)
  })
})
