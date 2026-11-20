export type PeopleResult<T> = { ok: true; value: T } | { ok: false; error: string }

/** A person (account) on this computer. The name is whatever they typed; nothing is filled in for them. */
export interface Person { id: string; name: string; planetId: string; createdAt: string; /** The country of the account (ISO code), chosen when it was made; optional. */ country?: string; /** Set on the accounts made in Voids Plans; the accounts of Earthly Being have none. */ world?: 'void-plans' }
export interface PeopleState { people: Person[]; activeId: string | null }

/** window.api.people: the accounts. Creating one is allowed only on a planet where life is possible. */
export interface PeopleApi {
  list: () => Promise<PeopleResult<PeopleState>>
  create: (name: string, planetId: string, country?: string) => Promise<PeopleResult<PeopleState>>
  setActive: (id: string) => Promise<PeopleResult<PeopleState>>
}
