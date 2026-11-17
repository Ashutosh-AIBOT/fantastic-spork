import type { HubStore } from '../../hubs'
import { CompanyWallError, activeGrant } from '../../hubs'
import type { HubCandidate, HubCreateRequest, HubGrantRequest, HubMemberRequest, HubMemberView, HubsResult, HubView } from '../../shared/contracts/hubs'
import type { DashboardProject } from '../../shared/dashboard-contract'
import { powerHealth } from '../../shared/powers'
import { suiteRegistry } from '../../shared/suites'
import { TraceDenied, type TraceBuffer, type TraceEvent, type TraceOptions } from '../../shared/trace'

export interface HubsDeps {
  store: HubStore
  listProjects: () => Promise<DashboardProject[]>
  profileName: (profileId: string) => Promise<string>
  /** Older cards have no company; they belong to the first one (the same rule the screens use). */
  firstCompanyId?: () => Promise<string | undefined>
  trace: Pick<TraceBuffer, 'read'>
  /** Runs a call and writes exactly one terminal trace event for it. */
  traceRun: <T>(options: TraceOptions, fn: () => Promise<T>) => Promise<T>
}

const ok = <T>(value: T): HubsResult<T> => ({ ok: true, value })
const fail = (e: unknown): HubsResult<never> => ({ ok: false, error: e instanceof Error ? e.message : String(e) })
const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')

export function createHubsHandlers(d: HubsDeps) {
  const traced = <T>(event: string, companyId: string, hubId: string | undefined, fn: () => Promise<T>): Promise<T> =>
    d.traceRun({ event, companyId, hubId, controller: 'hub' }, async () => {
      try { return await fn() } catch (e) { throw e instanceof CompanyWallError ? new TraceDenied(e.message) : e }
    })
  const hubOf = async (hubId: unknown) => {
    const hub = (await d.store.listHubsAll()).find((h) => h.id === text(hubId))
    if (!hub) throw new Error('This hub no longer exists.')
    return hub
  }
  const companyOf = async (p: DashboardProject): Promise<string> => p.companyId ?? (await d.firstCompanyId?.()) ?? ''
  const refOf = async (p: DashboardProject) => ({ id: p.id, companyId: await companyOf(p), profileId: p.profileId })

  async function viewOf(hubId: string): Promise<HubView> {
    const all = await d.store.listHubsAll()
    const hub = all.find((h) => h.id === hubId)
    if (!hub) throw new Error('This hub no longer exists.')
    const [projects, grants, tasks] = await Promise.all([d.listProjects(), d.store.grantsOf(hubId), d.store.tasksOf(hubId)])
    const members: HubMemberView[] = []
    for (const cardId of hub.memberCardIds) {
      const p = projects.find((x) => x.id === cardId)
      if (!p) { members.push({ cardId, cardName: 'Card removed', profileId: '', profileName: '', powers: [], grant: null, present: false }); continue }
      const powers = suiteRegistry.list()
        .filter((s) => p.powers?.[s.id]?.enabled)
        .map((s) => ({ id: s.id, name: s.name, state: powerHealth(p.sources, s.id).status }))
      members.push({ cardId, cardName: p.name, profileId: p.profileId, profileName: await d.profileName(p.profileId), powers, grant: activeGrant(grants, hubId, cardId)?.level ?? null, present: true })
    }
    return { hub, members, tasks }
  }

  const run = async <T>(fn: () => Promise<T>): Promise<HubsResult<T>> => { try { return ok(await fn()) } catch (e) { return fail(e) } }
  const cardOf = async (cardId: unknown): Promise<DashboardProject> => {
    const p = (await d.listProjects()).find((x) => x.id === text(cardId))
    if (!p) throw new Error('This card no longer exists.')
    return p
  }

  return {
    list: (companyId: string) => run(() => d.store.listHubs(text(companyId))),
    async candidates(req: { companyId: string; hubId?: string }): Promise<HubsResult<HubCandidate[]>> {
      return run(async () => {
        const hub = req.hubId ? (await d.store.listHubsAll()).find((h) => h.id === req.hubId) : undefined
        const all = await d.listProjects()
        const cards = (await Promise.all(all.map(async (p) => ((await companyOf(p)) === text(req.companyId) ? p : null)))).filter((p): p is DashboardProject => p !== null)
        return Promise.all(cards.map(async (p) => ({ cardId: p.id, cardName: p.name, profileId: p.profileId, profileName: await d.profileName(p.profileId), member: hub?.memberCardIds.includes(p.id) ?? false })))
      })
    },
    view: (hubId: string) => run(() => viewOf(text(hubId))),
    create: (req: HubCreateRequest) => run(async () => {
      const cards = await Promise.all((req?.cardIds ?? []).map(cardOf))
      const id = d.store.newHubId()
      return traced('hub.create', text(req?.companyId), id, async () => d.store.create({ id, companyId: text(req?.companyId), name: text(req?.name), createdBy: 'owner', cards: await Promise.all(cards.map(refOf)) }))
    }),
    addMember: (req: HubMemberRequest) => run(async () => {
      const hub = await hubOf(req?.hubId)
      const card = await cardOf(req?.cardId)
      await traced('hub.add-member', hub.companyId, hub.id, async () => d.store.add(hub.id, await refOf(card)))
      return viewOf(hub.id)
    }),
    removeMember: (req: HubMemberRequest) => run(async () => {
      const hub = await hubOf(req?.hubId)
      await traced('hub.remove-member', hub.companyId, hub.id, () => d.store.remove(hub.id, text(req?.cardId)))
      return viewOf(hub.id)
    }),
    setGrant: (req: HubGrantRequest) => run(async () => {
      const hub = await hubOf(req?.hubId)
      if (!hub.memberCardIds.includes(text(req?.cardId))) throw new Error('That card is not a member of this hub.')
      await traced(req.level ? 'hub.grant' : 'hub.revoke', hub.companyId, hub.id, () => d.store.setGrant(hub.id, text(req.cardId), req.level, 'owner'))
      return viewOf(hub.id)
    }),
    delete: (hubId: string) => run(async () => {
      const hub = await hubOf(hubId)
      await traced('hub.delete', hub.companyId, hub.id, () => d.store.deleteHub(hub.id))
      return true as const
    }),
    activity: (hubId: string) => run(async (): Promise<TraceEvent[]> => {
      const hub = await hubOf(hubId)
      return d.trace.read(hub.companyId, `hub:${hub.id}`)
    })
  }
}
