import { countryByCode } from '../../shared/countries'
import { randomUUID } from 'node:crypto'
import { promises as fs } from 'node:fs'
import { dirname } from 'node:path'
import { lifeOf } from '../../shared/cosmos'
import type { Person, PeopleState } from '../../shared/ipc-contract'
import { atomicWriteFile } from '../storage/atomic-write'

const MAX_NAME = 60

/** The people (accounts) of this computer, each living on one planet. Saved in one small file. A person is added only where life is possible; the rule is checked here, not only in the screen. */
export class PeopleStore {
  private cache: PeopleState | null = null
  constructor(private readonly filePath: string, private readonly newId: () => string = randomUUID, private readonly now: () => number = Date.now) {}

  private async load(): Promise<PeopleState> {
    if (this.cache) return this.cache
    try {
      const raw = JSON.parse(await fs.readFile(this.filePath, 'utf8')) as Partial<PeopleState>
      const people = Array.isArray(raw.people) ? raw.people.filter((p): p is Person => Boolean(p && typeof p.id === 'string' && typeof p.name === 'string' && typeof p.planetId === 'string')) : []
      this.cache = { people, activeId: people.some((p) => p.id === raw.activeId) ? (raw.activeId as string) : null }
    } catch { this.cache = { people: [], activeId: null } }
    return this.cache
  }

  private async save(state: PeopleState): Promise<PeopleState> {
    await fs.mkdir(dirname(this.filePath), { recursive: true })
    await atomicWriteFile(this.filePath, JSON.stringify(state, null, 2))
    this.cache = state
    return state
  }

  list(): Promise<PeopleState> { return this.load() }

  async create(name: string, planetId: string, country?: string): Promise<PeopleState> {
    const clean = String(name ?? '').replace(/\s+/g, ' ').trim()
    if (clean.length === 0) throw new Error('Please add your name.')
    if (clean.length > MAX_NAME) throw new Error(`A name can have at most ${MAX_NAME} characters.`)
    const life = lifeOf(String(planetId ?? ''))
    if (!life.possible) throw new Error(`Life is not possible here yet. ${life.reason}`)
    const state = await this.load()
    if (state.people.some((p) => p.planetId === planetId && p.name.toLowerCase() === clean.toLowerCase())) throw new Error('This name already has an account on this planet.')
    const known = typeof country === 'string' && countryByCode(country) ? country : undefined // only a real country is kept
    const person: Person = { id: this.newId(), name: clean, planetId, createdAt: new Date(this.now()).toISOString(), ...(known ? { country: known } : {}) }
    return this.save({ people: [...state.people, person], activeId: person.id })
  }

  async setActive(id: string): Promise<PeopleState> {
    const state = await this.load()
    if (!state.people.some((p) => p.id === id)) throw new Error('No such account.')
    return this.save({ ...state, activeId: id })
  }
}
