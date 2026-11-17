import { addMember, createHub, removeMember } from './rules'
import { grant as grantTo, revoke as revokeFrom } from './grants'
import type { GrantLevel, Hub, HubCardRef, HubGrant, HubTask } from './model'

export interface HubData {
  hubs: Hub[]
  grants: HubGrant[]
  tasks: HubTask[]
}

/** Where hub data lives. The shell passes a file-backed one; tests pass memory. */
export interface HubPersist {
  load(): Promise<HubData>
  save(data: HubData): Promise<void>
}

export const emptyHubData = (): HubData => ({ hubs: [], grants: [], tasks: [] })

/** Hubs, grants and tasks. Every write goes through the rules, so the company wall cannot be skipped. */
export class HubStore {
  private chain: Promise<unknown> = Promise.resolve()
  constructor(private readonly persist: HubPersist, private readonly newId: () => string) {}

  private update<T>(fn: (d: HubData) => { data: HubData; value: T }): Promise<T> {
    const run = this.chain.then(async () => {
      const { data, value } = fn(await this.persist.load())
      await this.persist.save(data)
      return value
    })
    this.chain = run.catch(() => undefined)
    return run
  }

  async listHubs(companyId: string): Promise<Hub[]> {
    return (await this.persist.load()).hubs.filter((h) => h.companyId === companyId)
  }
  /** A fresh hub id, so a caller can trace the creation under the hub it makes. */
  newHubId(): string { return this.newId() }

  async listHubsAll(): Promise<Hub[]> {
    return (await this.persist.load()).hubs
  }
  async tasksOf(hubId: string): Promise<HubTask[]> {
    return (await this.persist.load()).tasks.filter((t) => t.hubId === hubId)
  }
  async grantsOf(hubId: string): Promise<HubGrant[]> {
    return (await this.persist.load()).grants.filter((g) => g.hubId === hubId)
  }

  create(input: { id?: string; companyId: string; name: string; createdBy: string; cards: readonly HubCardRef[] }): Promise<Hub> {
    return this.update((d) => {
      const hub = createHub({ ...input, id: input.id ?? this.newId() })
      return { data: { ...d, hubs: [...d.hubs, hub] }, value: hub }
    })
  }

  add(hubId: string, card: HubCardRef): Promise<Hub> {
    return this.update((d) => {
      const hub = d.hubs.find((h) => h.id === hubId)
      if (!hub) throw new Error(`Hub not found: ${hubId}`)
      const next = addMember(hub, card)
      return { data: { ...d, hubs: d.hubs.map((h) => (h.id === hubId ? next : h)) }, value: next }
    })
  }

  remove(hubId: string, cardId: string): Promise<Hub> {
    return this.update((d) => {
      const hub = d.hubs.find((h) => h.id === hubId)
      if (!hub) throw new Error(`Hub not found: ${hubId}`)
      const r = removeMember(hub, cardId, d.grants, d.tasks)
      return { data: { hubs: d.hubs.map((h) => (h.id === hubId ? r.hub : h)), grants: r.grants, tasks: r.tasks }, value: r.hub }
    })
  }

  setGrant(hubId: string, cardId: string, level: GrantLevel | null, grantedBy: string): Promise<HubGrant[]> {
    return this.update((d) => {
      const grants = level ? grantTo(d.grants, { hubId, cardId, level, grantedBy }) : revokeFrom(d.grants, hubId, cardId)
      return { data: { ...d, grants }, value: grants.filter((g) => g.hubId === hubId) }
    })
  }

  /** Deleting a hub removes its grants and tasks too. */
  deleteHub(hubId: string): Promise<void> {
    return this.update((d) => ({
      data: { hubs: d.hubs.filter((h) => h.id !== hubId), grants: d.grants.filter((g) => g.hubId !== hubId), tasks: d.tasks.filter((t) => t.hubId !== hubId) },
      value: undefined
    }))
  }
}
