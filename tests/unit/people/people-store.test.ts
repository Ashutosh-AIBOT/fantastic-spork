import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { PeopleStore } from '../../../src/main/people/people-store'
import { setWorld } from '../../../src/main/world'

let dir: string
let n = 0
const make = (): PeopleStore => new PeopleStore(join(dir, 'people.json'), () => `id${++n}`, () => Date.parse('2026-11-18T00:00:00Z'))
beforeEach(() => { setWorld('earth'); dir = mkdtempSync(join(tmpdir(), 'people-')); n = 0 })
afterEach(() => rmSync(dir, { recursive: true, force: true }))

describe('PeopleStore', () => {
  it('starts with nobody, and nothing is filled in', async () => {
    expect(await make().list()).toEqual({ people: [], activeId: null })
  })
  it('creates an account on Earth with the typed name, trimmed, and makes it active', async () => {
    const s = await make().create('  Asha   Rao ', 'earth')
    expect(s.people).toEqual([{ id: 'id1', name: 'Asha Rao', planetId: 'earth', createdAt: '2026-11-18T00:00:00.000Z', level: 'L8', baseId: 'L8', customFields: {} }])
    expect(s.activeId).toBe('id1')
  })
  it('keeps the optional country of an account only when it is a real country (All = none)', async () => {
    const s = await make().create('Asha', 'earth', 'IN')
    expect(s.people[0].country).toBe('IN')
    expect((await make().create('Bina', 'earth', 'XX')).people[1].country).toBeUndefined()
    expect((await make().create('Chen', 'earth')).people[2].country).toBeUndefined()
  })
  it('refuses a planet where life is not possible, with the reason', async () => {
    await expect(make().create('Asha', 'mars')).rejects.toThrow(/Life is not possible here yet.*no liquid water/)
    await expect(make().create('Asha', 'proxima-b')).rejects.toThrow(/Life is not possible/)
    expect((await make().list()).people).toEqual([])
  })
  it('refuses an empty name, a name over 60 characters and a duplicate on the same planet', async () => {
    const s = make()
    await expect(s.create('   ', 'earth')).rejects.toThrow(/add your name/i)
    await expect(s.create('x'.repeat(61), 'earth')).rejects.toThrow(/at most 60/)
    await s.create('Asha', 'earth')
    await expect(s.create('asha', 'earth')).rejects.toThrow(/already has an account/)
  })
  it('keeps people between runs and switches the active person', async () => {
    const a = make(); await a.create('Asha', 'earth'); await a.create('Ravi', 'earth')
    const b = make()
    expect((await b.list()).people.map((p) => p.name)).toEqual(['Asha', 'Ravi'])
    expect((await b.setActive('id1')).activeId).toBe('id1')
    expect((await make().list()).activeId).toBe('id1')
    await expect(b.setActive('nope')).rejects.toThrow(/No such account/)
  })
  it('a damaged file means nobody, not a crash', async () => {
    writeFileSync(join(dir, 'people.json'), '{not json')
    expect(await make().list()).toEqual({ people: [], activeId: null })
  })
  it('Voids Plans has its own accounts and its own active one; neither world sees the other, and both are kept in the file', async () => {
    const store = make()
    await store.create('Asha', 'earth')
    setWorld('void-plans')
    const seededNames = ['System-Controlled', 'Ashutosh', 'Thiago Barbosa Lima', 'Amara Okafor', 'Mateo Fernández', 'Liam O’Connor', 'Wei Chen', 'Kwame Mensah']
    expect((await store.list()).people.map((x) => x.name)).toEqual(seededNames)
    const v = await store.create('Asha', 'earth')
    expect(v.people.map((p) => [p.name, p.world])).toEqual([...seededNames.map((n) => [n, 'void-plans']), ['Asha', 'void-plans']]); expect(v.activeId).toBe('id2')
    setWorld('earth')
    const e = await make().list()
    expect(e.people.map((p) => p.id)).toEqual(['id1']); expect(e.activeId).toBe('id1')
    await expect(store.setActive('id2')).rejects.toThrow('No such account.')
    setWorld('void-plans'); expect((await make().list()).activeId).toBe('id2')
  })
  it('a hand-written person who was replaced is removed from the saved people, and the new ones are added', async () => {
    const { writeFileSync } = await import('node:fs'); const file = join(dir, 'people.json')
    writeFileSync(file, JSON.stringify({ people: [{ id: 'vp-person-yuto', name: 'Yuto Tanaka', planetId: 'earth', createdAt: 'x', world: 'void-plans' }], activeId: null, activeVoid: 'vp-person-yuto' }))
    setWorld('void-plans'); const store = new PeopleStore(file); const state = await store.list()
    expect(state.people.map((p) => p.name)).not.toContain('Yuto Tanaka'); expect(state.people.map((p) => p.name)).toContain('Wei Chen'); expect(state.activeId).toBe('vp-person-system-controlled')
    writeFileSync(file, JSON.stringify({ people: [{ id: 'vp-person-liam', name: 'Liam O’Connor', planetId: 'earth', country: 'IE', createdAt: 'x', world: 'void-plans' }], activeId: null, activeVoid: null }))
    setWorld('void-plans'); expect((await new PeopleStore(file).list()).people.find((p) => p.id === 'vp-person-liam')!.country).toBe('US') // a changed country in the person's folder is brought over
  })
})
