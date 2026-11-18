export type PeopleResult<T> = { ok: true; value: T } | { ok: false; error: string }

/** A person (account) on this computer. The name is whatever they typed; nothing is filled in for them. */
export interface Person { id: string; name: string; planetId: string; createdAt: string }
export interface PeopleState { people: Person[]; activeId: string | null }

/** window.api.people: the accounts. Creating one is allowed only on a planet where life is possible. */
export interface PeopleApi {
  list: () => Promise<PeopleResult<PeopleState>>
  create: (name: string, planetId: string) => Promise<PeopleResult<PeopleState>>
  setActive: (id: string) => Promise<PeopleResult<PeopleState>>
}
