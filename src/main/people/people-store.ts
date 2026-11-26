import { countryByCode } from '../../shared/countries'
import { randomUUID } from 'node:crypto'
import { promises as fs } from 'node:fs'
import { dirname } from 'node:path'
import { lifeOf } from '../../shared/cosmos'
import { createFromLevelBase } from '../../shared/card-levels'
import { migrateCardLevelRecord, stampKnownLevel } from '../../shared/card-level-migrate'
import type { Person, PeopleState } from '../../shared/ipc-contract'
import { atomicWriteFile } from '../storage/atomic-write'
import { SEED_PEOPLE } from '../../shared/persons'
import { RETIRED_PEOPLE, personById } from '../../voidsplan'
import { personKey, setPerson, worldNow } from '../world'

const MAX_NAME = 60

type Stored = PeopleState & { activeVoid: string | null }

/** The people (accounts) of this computer, each living on one planet. Saved in one small file. A person is added only where life is possible; the rule is checked here, not only in the screen. Voids Plans has its own accounts (`world: 'void-plans'`) and its own active one; every answer shows the chosen world only. */
export class PeopleStore {
  private cache: Stored | null = null
  constructor(private readonly filePath: string, private readonly newId: () => string = randomUUID, private readonly now: () => number = Date.now) {}

  private async load(): Promise<Stored> {
    if (this.cache) return this.cache
    try {
      const raw = JSON.parse(await fs.readFile(this.filePath, 'utf8')) as Partial<Stored>
      const people = Array.isArray(raw.people) ? raw.people.filter((p): p is Person => Boolean(p && typeof p.id === 'string' && typeof p.name === 'string' && typeof p.planetId === 'string')).map((p) => migrateCardLevelRecord(p as unknown as Record<string, unknown>, 'L8') as unknown as Person) : []
      const active = (id: unknown, voids: boolean): string | null => (typeof id === 'string' && people.some((p) => p.id === id && (p.world === 'void-plans') === voids) ? id : null)
      this.cache = { people, activeId: active(raw.activeId, false), activeVoid: active(raw.activeVoid, true) }
    } catch { this.cache = { people: [], activeId: null, activeVoid: null } }
    const retired = this.cache.people.filter((p) => RETIRED_PEOPLE.includes(p.id)) // a hand-written person who was replaced goes
    if (retired.length > 0) this.cache = { ...this.cache, people: this.cache.people.filter((p) => !RETIRED_PEOPLE.includes(p.id)), activeVoid: RETIRED_PEOPLE.includes(this.cache.activeVoid ?? '') ? null : this.cache.activeVoid }
    let edited = false // a hand-written person is what their folder says: a changed name or country is brought over
    this.cache = { ...this.cache, people: this.cache.people.map((p) => { const w = SEED_PEOPLE.find((x) => x.id === p.id); if (!w || (p.name === w.name && p.country === w.country)) return p; edited = true; const { country: _old, ...rest } = p; return { ...rest, name: w.name, ...(w.country ? { country: w.country } : {}) } }) }
    const missing = SEED_PEOPLE.filter((s) => !this.cache!.people.some((p) => p.id === s.id)) // the hand-written people always live in Voids Plans
    if ((retired.length > 0 || edited) && missing.length === 0) await this.save(this.cache)
    if (missing.length > 0) {
      const c = this.cache
      await this.save({ ...c, people: [...c.people, ...missing.map((s) => ({ ...s, world: 'void-plans' as const }))], activeVoid: c.activeVoid ?? SEED_PEOPLE[0]!.id })
    }
    this.syncPerson(this.cache)
    return this.cache
  }

  /** Voids Plans lists only the active person's workspaces, profiles and cards: main is told whose they are (the hand-written people by their name, the others by the start of their id). */
  private syncPerson(state: Stored): void {
    const who = state.people.find((p) => p.id === state.activeVoid)
    setPerson(who ? personKey(who, personById(who.id)?.slug) : null)
  }

  private async save(state: Stored): Promise<PeopleState> {
    await fs.mkdir(dirname(this.filePath), { recursive: true })
    state = { ...state, people: state.people.map((p) => stampKnownLevel(p, 'L8')) }
    await atomicWriteFile(this.filePath, JSON.stringify(state, null, 2))
    this.cache = state; this.syncPerson(state)
    return this.view(state)
  }

  /** The accounts of the chosen world only, with that world's active account. */
  private view(state: Stored): PeopleState {
    const voids = worldNow() === 'void-plans'
    return { people: state.people.filter((p) => (p.world === 'void-plans') === voids), activeId: voids ? state.activeVoid : state.activeId }
  }

  async list(): Promise<PeopleState> { return this.view(await this.load()) }
  /** Every account of every world (for the AI brief, which is asked by id). */
  async listAll(): Promise<Person[]> { return (await this.load()).people }

  async create(name: string, planetId: string, country?: string): Promise<PeopleState> {
    const clean = String(name ?? '').replace(/\s+/g, ' ').trim()
    if (clean.length === 0) throw new Error('Please add your name.')
    if (clean.length > MAX_NAME) throw new Error(`A name can have at most ${MAX_NAME} characters.`)
    const life = lifeOf(String(planetId ?? ''))
    if (!life.possible) throw new Error(`Life is not possible here yet. ${life.reason}`)
    const state = await this.load(); const voids = worldNow() === 'void-plans'
    if (this.view(state).people.some((p) => p.planetId === planetId && p.name.toLowerCase() === clean.toLowerCase())) throw new Error('This name already has an account on this planet.')
    const known = typeof country === 'string' && countryByCode(country) ? country : undefined // only a real country is kept
    const base = createFromLevelBase('L8', { id: this.newId(), name: clean, parentId: planetId })
    const person: Person = { id: base.id, name: clean, planetId, level: 'L8', baseId: base.inheritsFrom, customFields: base.customFields, createdAt: new Date(this.now()).toISOString(), ...(known ? { country: known } : {}), ...(voids ? { world: 'void-plans' as const } : {}) }
    return this.save({ ...state, people: [...state.people, person], ...(voids ? { activeVoid: person.id } : { activeId: person.id }) })
  }

  async setActive(id: string): Promise<PeopleState> {
    const state = await this.load()
    if (!this.view(state).people.some((p) => p.id === id)) throw new Error('No such account.')
    return this.save({ ...state, ...(worldNow() === 'void-plans' ? { activeVoid: id } : { activeId: id }) })
  }
}
