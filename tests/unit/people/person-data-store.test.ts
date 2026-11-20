import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { PersonDataStore } from '../../../src/main/people/person-data-store'

let dir: string; let n = 0
const make = (): PersonDataStore => new PersonDataStore(join(dir, 'person-data.json'), () => `e${++n}`, () => '2026-11-21T10:00:00.000Z')
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'pd-')); n = 0 })
afterEach(() => rmSync(dir, { recursive: true, force: true }))

describe('PersonDataStore', () => {
  it('starts empty, keeps an answer, removes it when emptied, and remembers across a restart', async () => {
    const s = make()
    expect(await s.get('p')).toEqual({ values: {}, entries: [] })
    expect((await s.setValue('p', 'about.city', '  Pune ')).values).toEqual({ 'about.city': 'Pune' })
    expect((await make().get('p')).values['about.city']).toBe('Pune')
    expect((await s.setValue('p', 'about.city', '  ')).values).toEqual({})
  })
  it('adds, changes and removes history entries; people do not see each other’s', async () => {
    const s = make()
    const a = await s.addEntry('p', { kind: 'checkin', data: { hours: 3, did: 'edit', done: false } })
    expect(a.entries[0]).toEqual({ id: 'e1', kind: 'checkin', at: '2026-11-21T10:00:00.000Z', data: { hours: 3, did: 'edit', done: false } })
    expect((await s.updateEntry('p', 'e1', { done: true })).entries[0]!.data.done).toBe(true)
    expect((await s.get('q')).entries).toEqual([])
    expect((await s.removeEntry('p', 'e1')).entries).toEqual([])
    await expect(s.updateEntry('p', 'nope', {})).rejects.toThrow('No such entry.')
  })
  it('refuses a bad field name or kind and drops values that are not text, numbers or true/false', async () => {
    const s = make()
    await expect(s.setValue('p', 'bad key!', 'x')).rejects.toThrow('Unknown field.')
    await expect(s.addEntry('p', { kind: 'other' as never, data: {} })).rejects.toThrow('Unknown kind of entry.')
    const e = (await s.addEntry('p', { kind: 'try', way: 'content', data: { what: 'x', obj: {} as never, 'bad key': 'y', n: NaN } })).entries[0]!
    expect(e.data).toEqual({ what: 'x' }); expect(e.way).toBe('content')
  })
})
