import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { stampKnownLevel } from '../../src/shared/card-level-migrate'
import { PeopleStore } from '../../src/main/people/people-store'
import { CompanyStore } from '../../src/main/company/company-store'

const temps: string[] = []
const temp = (): string => { const d = mkdtempSync(join(tmpdir(), 'level-guard-')); temps.push(d); return d }
afterEach(() => { while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true }) })

describe('P3: no card reaches disk without a valid level', () => {
  it('stampKnownLevel fills a missing level from the store and refuses an unknown one', () => {
    expect(stampKnownLevel({ id: 'a' }, 'L9')).toMatchObject({ level: 'L9', baseId: 'L9', customFields: {} })
    expect(stampKnownLevel({ id: 'a', level: 'L6', baseId: 'L6' }, 'L9').level).toBe('L6')
    expect(() => stampKnownLevel({ id: 'a', level: 'L13' }, 'L9')).toThrow(/no valid level/)
    expect(() => stampKnownLevel({ id: 'a', level: 'planet' }, 'L9')).toThrow(/no valid level/)
  })

  it('PeopleStore writes every person with level L8, including old records loaded without one', async () => {
    const dir = temp()
    const file = join(dir, 'people.json')
    writeFileSync(file, JSON.stringify({ people: [{ id: 'old', name: 'Old', planetId: 'earth', createdAt: '2025-01-01T00:00:00Z' }] }))
    await new PeopleStore(file).create('New', 'earth')
    const saved = JSON.parse(readFileSync(file, 'utf8')) as { people: Array<{ level?: string }> }
    expect(saved.people.length).toBeGreaterThanOrEqual(2)
    expect(saved.people.every((p) => p.level === 'L8')).toBe(true)
  })

  it('a person stored with a corrupted level is repaired to L8 on load and saved back as L8', async () => {
    const dir = temp()
    const file = join(dir, 'people.json')
    writeFileSync(file, JSON.stringify({ people: [{ id: 'bad', name: 'Bad', planetId: 'earth', createdAt: '2025-01-01T00:00:00Z', level: 'L99' }] }))
    await new PeopleStore(file).create('Next', 'earth')
    const saved = JSON.parse(readFileSync(file, 'utf8')) as { people: Array<{ id: string; level?: string }> }
    expect(saved.people.find((p) => p.id === 'bad')?.level).toBe('L8')
  })

  it('CompanyStore writes companies with level L9', async () => {
    const dir = temp()
    const store = new CompanyStore({ baseDir: dir, filePath: join(dir, 'companies.json') })
    await store.createCompany('Orbit Corp')
    const saved = JSON.parse(readFileSync(join(dir, 'companies.json'), 'utf8')) as { companies: Array<{ level?: string }> }
    expect(saved.companies.map((c) => c.level)).toEqual(['L9'])
  })
})
