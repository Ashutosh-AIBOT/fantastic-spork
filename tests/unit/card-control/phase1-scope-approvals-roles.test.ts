import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CardActivityStore } from '../../../src/main/card-activity/store'
import { buildCardControl } from '../../../src/main/card-control/build'
import { handleCardControlHttp } from '../../../src/main/card-control/http'
import { createCardControl, toolAllowed } from '../../../src/main/card-control/registry'
import { freelancerHarnessTools } from '../../../src/main/card-control/tools/freelancer-harness'
import { skillsUseTools } from '../../../src/main/card-control/tools/skills-use'
import { isInScope } from '../../../src/shared/card-scope'
import { belongsToPerson, personCards, resolveOwnerSlug, resolvePersonIdFromHomeCard, resolvePersonSlug } from '../../../src/shared/person-cards'
import type { UserSchedule } from '../../../src/shared/schedules'
import { fakeDeps } from './fakes'

const dirs: string[] = []
function tempDir(prefix = 'p1-'): string {
  const d = mkdtempSync(join(tmpdir(), prefix))
  dirs.push(d)
  return d
}

afterEach(() => {
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true })
  vi.unstubAllEnvs()
})

describe('Component 2A: create_profile_project L11 scope & path.json persistence', () => {
  it('preserves L11 in cardPath and persists path.json immediately so add_card_check passes isInScope', async () => {
    const actDir = tempDir('act-')
    const actStore = new CardActivityStore(actDir)
    const f = fakeDeps()
    const addedSchedules: UserSchedule[] = []
    const L11_PATH = [
      { level: 'L1' as const, id: 'L1:the-void', name: 'The Void' },
      { level: 'L11' as const, id: 'vp-ashutosh-card-profilehome', name: 'Profile Home' }
    ]
    actStore.savePath('vp-ashutosh-card-profilehome', L11_PATH)

    f.deps.activity = {
      ...f.deps.activity,
      read: (q) => actStore.read(q),
      cards: () => actStore.cards(),
      savePath: (id, path) => actStore.savePath(id, path)
    }
    f.deps.cards = {
      pathOf: (id) => actStore.pathOf(id),
      schedules: (q) => addedSchedules.filter((s) => s.cardId === q.cardId),
      addSchedule: (q) => {
        const s = { id: `sch-${addedSchedules.length}`, enabled: true, createdAt: 'now', ...q } as UserSchedule
        addedSchedules.push(s)
        return s
      },
      systemJobs: () => []
    }
    const ctrl = buildCardControl(f.deps, () => undefined)
    const l11Ctx = { personId: 'vp-person-ashutosh', caller: 'mcp:hermes', card: { id: 'vp-ashutosh-card-profilehome', level: 'L11' as const, path: L11_PATH } }

    const created = await ctrl.call('create_profile_project', { name: 'Client Build', cardType: 'freelance' }, l11Ctx)
    expect(created.status).toBe('done')
    const projId = (created as { status: 'done'; result: { id: string } }).result.id

    const savedPath = actStore.pathOf(projId)
    expect(savedPath).not.toBeNull()
    expect(savedPath!.map((s) => s.level)).toEqual(['L1', 'L11', 'L12'])
    expect(isInScope(L11_PATH, savedPath!)).toBe(true)

    const chk = await ctrl.call('add_card_check', { cardId: projId, title: 'Daily review', type: 'daily', time: '10:00' }, l11Ctx)
    expect(chk.status).toBe('done')
  })
})

describe('Component 2B: Dynamic people resolution (person-cards, http, logs)', () => {
  it('never falls back to ashutosh for unknown/dynamic person UUIDs and isolates projects', async () => {
    const dynId = '8f4a2c10-9911-4abc-8822-1234567890ab'
    const slug = resolvePersonSlug(dynId, [{ id: dynId, name: 'Elena' }])
    expect(slug).not.toBe('ashutosh')
    expect(slug).toBe('p8f4a2c1099')

    const projects = [
      { id: 'legacy-ash-card', name: 'Ash Card', profileId: 'p1', teamId: 't1', appId: 'slack', tokenSource: 'oauth', monitors: [], clientName: 'C', createdAt: '' },
      { id: `vp-${slug}-card-1`, name: 'Elena Card', profileId: `vp-${slug}-pr`, companyId: `vp-${slug}-co`, teamId: 't2', appId: 'slack', tokenSource: 'oauth', monitors: [], clientName: 'C', createdAt: '' },
      { id: 'profile-home-prof-elena', name: 'Profile Home', cardType: 'smart_ai', profileId: 'prof-elena', companyId: `vp-${slug}-co`, teamId: 't2', appId: 'slack', tokenSource: 'oauth', monitors: [], clientName: 'Elena', createdAt: '' }
    ] as never[]

    expect(belongsToPerson(projects[0], slug, dynId)).toBe(false)
    expect(personCards(projects, dynId).map((p) => p.id)).toEqual([`vp-${slug}-card-1`])
    expect(personCards(projects, 'vp-person-ashutosh').map((p) => p.id)).toEqual(['legacy-ash-card'])
    expect(resolvePersonIdFromHomeCard('profile-home-prof-elena', projects, [{ id: dynId, name: 'Elena' }])).toBe(dynId)
    expect(resolveOwnerSlug([{ id: dynId, name: 'Elena' }])).toBe(slug)
  })

  it('handleCardControlHttp resolves dynamic L11 Profile Home personId via resolvePerson', async () => {
    const seenPersons: string[] = []
    const ctrl = createCardControl([{ name: 'ping_card', title: 'Ping', description: 'Ping card tool', tier: 'read', cardPack: true, input: { type: 'object', properties: {} }, run: async (_a, ctx) => { seenPersons.push(ctx.personId); return { personId: ctx.personId } } }], () => undefined)
    const token = 'test-token-dyn-0123456789'
    vi.stubEnv('COSMIC_MCP_TOKEN', token)
    vi.resetModules()
    const { createHealthServer: mkSrv } = await import('../../../src/main/laptop/health-server')
    const srv = mkSrv((req, res, path, person) => handleCardControlHttp(
      ctrl, req, res, path, person,
      (id) => (id === 'profile-home-prof-99' ? { id, level: 'L11', path: [{ level: 'L11', id, name: 'Profile Home' }] } : null),
      async (card) => (card.id === 'profile-home-prof-99' ? 'dyn-person-99' : null)
    ))
    await new Promise<void>((r) => srv.listen(0, '127.0.0.1', r))
    try {
      const port = (srv.address() as { port: number }).port
      const resp = await fetch(`http://127.0.0.1:${port}/api/mcp/call`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-mcp-token': token, 'x-mcp-card': 'profile-home-prof-99' },
        body: JSON.stringify({ name: 'ping_card', arguments: {} })
      })
      expect(resp.status).toBe(200)
      expect(seenPersons).toEqual(['dyn-person-99'])
    } finally {
      srv.close()
    }
  })

  it('read_logs respects dynamic ownerSlug and includes dynamic Profile Home card logs', async () => {
    const f = fakeDeps()
    const dynId = 'dyn-owner-1'
    const slug = resolvePersonSlug(dynId)
    f.deps.listPeople = async () => [{ id: dynId, name: 'Owner' }]
    f.deps.projects.list = async () => [
      { id: 'profile-home-dyn', name: 'Profile Home', cardType: 'smart_ai', profileId: 'prof-dyn', companyId: `vp-${slug}-co`, teamId: 't1', appId: 'slack', tokenSource: 'oauth', monitors: [], clientName: 'Owner', createdAt: '' } as never
    ]
    f.deps.logs.recent = () => [
      { t: 1, level: 'info', category: 'app', message: 'laptop log' } as never,
      { t: 2, level: 'info', category: 'a2a', projectId: 'profile-home-dyn', message: 'dyn home log' } as never
    ]
    const ctrl = buildCardControl(f.deps, () => undefined)
    const laptopRes = await ctrl.call('read_logs', { scope: 'laptop' }, { personId: dynId, caller: 'mcp:test' })
    expect(laptopRes).toMatchObject({ status: 'done', result: [{ message: 'laptop log' }] })
    const cardRes = await ctrl.call('read_logs', { scope: 'card' }, { personId: dynId, caller: 'mcp:test' })
    expect(cardRes).toMatchObject({ status: 'done', result: [{ message: 'dyn home log' }] })
  })
})

describe('Component 2C & 2D: ApprovalQueue ctx.card, list_approvals cardPack, & Freelancer role guards', () => {
  it('preserves ctx.card in ApprovalQueue across decide(), exposes list_approvals on L12 scoped to card', async () => {
    const capturedCtx: Array<{ cardId?: string; level?: string; argCardId?: unknown }> = []
    const approveTool = {
      name: 'computer_use_action', title: 'CUA', description: 'Run CUA action', tier: 'approve' as const, cardPack: true,
      input: { type: 'object' as const, properties: { action: { type: 'string' as const } }, required: ['action'] },
      run: async (args: Record<string, unknown>, ctx: { card?: { id: string; level: string } }) => {
        capturedCtx.push({ cardId: ctx.card?.id, level: ctx.card?.level, argCardId: args.cardId })
        return { ok: true, ranOn: args.cardId ?? ctx.card?.id }
      }
    }
    const f = fakeDeps()
    const ctrl = buildCardControl(f.deps, () => undefined)
    const queue = ctrl
    expect(queue).toBeDefined()

    const customCtrl = createCardControl([approveTool, ...buildCardControl(f.deps, () => undefined).list().filter((t) => t.name === 'list_approvals').map(() => ({
      name: 'list_approvals', title: 'List', description: 'List approvals', tier: 'read' as const, cardPack: true,
      input: { type: 'object' as const, properties: {} },
      run: async () => ({})
    }))], () => undefined)
    const l12Ctx = { personId: 'vp-person-ashutosh', caller: 'mcp:hermes', card: { id: 'free-card-1', level: 'L12' as const, cardType: 'freelance', path: [] } }

    const queued = await customCtrl.call('computer_use_action', { action: 'list_windows' }, l12Ctx)
    expect(queued.status).toBe('queued')
    if (queued.status !== 'queued') throw new Error('expected queued')

    const decided = await customCtrl.decide(queued.approvalId, true)
    expect(decided.decision).toBe('approved')
    expect(capturedCtx).toEqual([{ cardId: 'free-card-1', level: 'L12', argCardId: 'free-card-1' }])

    // Real buildCardControl exposes list_approvals to L12 cards and scopes it to that card
    const realCtrl = buildCardControl(f.deps, () => undefined)
    expect(realCtrl.listFor({ card: l12Ctx.card }).some((t) => t.name === 'list_approvals')).toBe(true)
    const q1 = await realCtrl.call('computer_use_action', { action: 'list_windows' }, l12Ctx)
    const q2 = await realCtrl.call('computer_use_action', { action: 'list_windows' }, { personId: 'vp-person-ashutosh', caller: 'mcp:hermes', card: { id: 'free-card-2', level: 'L12' as const, cardType: 'freelance', path: [] } })
    expect(q1.status).toBe('queued')
    expect(q2.status).toBe('queued')
    const listed = await realCtrl.call('list_approvals', {}, l12Ctx)
    expect(listed.status).toBe('done')
    const pending = (listed as { status: 'done'; result: { pending: Array<{ args: { cardId?: string } }> } }).result.pending
    expect(pending).toHaveLength(1)
    expect(pending[0]!.args.cardId).toBe('free-card-1')

    // skills-use uses args.cardId ?? ctx.card?.id
    const cuaTool = skillsUseTools().find((t) => t.name === 'computer_use_toggle')!
    const toggled = await cuaTool.run({ enabled: false, cardId: 'free-card-1' } as never, { personId: 'vp-person-ashutosh', caller: 'ui' })
    expect(toggled).toMatchObject({ enabled: false })
  })

  it('denies freelancer_* on non-freelancer cards and enforces cardType & ownership even from L11', async () => {
    const saasL12 = { id: 'proj-saas', level: 'L12' as const, path: [], cardType: 'saas_startup' }
    const freeL12 = { id: 'proj-free', level: 'L12' as const, path: [], cardType: 'freelance' }
    const l5Card = { id: 'L5:sol', level: 'L5' as const, path: [] }

    expect(toolAllowed({ name: 'freelancer_get_goals', cardPack: true }, { card: saasL12 })).toBe(false)
    expect(toolAllowed({ name: 'freelancer_coding_harness', cardPack: true }, { card: l5Card })).toBe(false)
    expect(toolAllowed({ name: 'freelancer_get_goals', cardPack: true }, { card: freeL12 })).toBe(true)

    const f = fakeDeps()
    f.deps.projects.list = async () => [
      { id: 'proj-saas', name: 'SaaS', cardType: 'saas_startup', profileId: 'p1', teamId: 't1', appId: 'slack', tokenSource: 'oauth', monitors: [], clientName: 'C', createdAt: '' } as never,
      { id: 'proj-free', name: 'Freelance', cardType: 'freelance', profileId: 'p1', teamId: 't1', appId: 'slack', tokenSource: 'oauth', monitors: [], clientName: 'C', createdAt: '' } as never,
      { id: 'vp-thiago-free', name: 'Thiago Free', cardType: 'freelance', profileId: 'vp-thiago-p', teamId: 't2', appId: 'slack', tokenSource: 'oauth', monitors: [], clientName: 'C', createdAt: '' } as never
    ]
    const tools = freelancerHarnessTools(f.deps)
    const getGoals = tools.find((t) => t.name === 'freelancer_get_goals')!
    const l11Ctx = { personId: 'vp-person-ashutosh', caller: 'mcp:hermes', card: { id: 'vp-ashutosh-card-profilehome', level: 'L11' as const, path: [] } }

    await expect(getGoals.run({ projectId: 'proj-saas' }, l11Ctx)).rejects.toThrow('Freelancer')
    await expect(getGoals.run({ projectId: 'vp-thiago-free' }, l11Ctx)).rejects.toThrow('No such project card')
    expect(await getGoals.run({ projectId: 'proj-free' }, l11Ctx)).toMatchObject({ initialized: false, cardId: 'proj-free' })

    // Even an L12 call with spoofed ctx.card cannot bypass ownership of another person's card in store
    const spoofedL12 = { personId: 'vp-person-ashutosh', caller: 'mcp:hermes', card: { id: 'vp-thiago-free', level: 'L12' as const, cardType: 'freelance', path: [] } }
    await expect(getGoals.run({}, spoofedL12)).rejects.toThrow('No such project card')
  })

  it('allows dynamic-UUID person session (no ctx.card) to create_profile_project and immediately call add_card_check & list_card_activity', async () => {
    const actDir = tempDir('dyn-act-')
    const actStore = new CardActivityStore(actDir)
    const dynId = '9911aa22-3344-5566-7788-9900aabbccdd'
    const f = fakeDeps()
    const storedProjects: Array<Record<string, unknown>> = [
      { id: 'profile-home-prof-dyn', name: 'Profile Home', cardType: 'smart_ai', profileId: 'prof-dyn', personId: dynId, teamId: 't1', appId: 'slack', tokenSource: 'oauth', monitors: [], clientName: 'Dyn', createdAt: '' }
    ]
    const addedSchedules: UserSchedule[] = []
    f.deps.listPeople = async () => [{ id: dynId, name: 'DynOwner' }]
    f.deps.projects = {
      list: async () => storedProjects as never,
      upsert: async (p) => { storedProjects.push(p as never); return p },
      remove: async () => undefined
    }
    f.deps.activity = {
      ...f.deps.activity,
      read: (q) => actStore.read(q),
      cards: () => actStore.cards(),
      savePath: (id, path) => actStore.savePath(id, path)
    }
    f.deps.cards = {
      pathOf: (id) => actStore.pathOf(id),
      schedules: (q) => addedSchedules.filter((s) => s.cardId === q.cardId),
      addSchedule: (q) => { const s = { id: `sch-${addedSchedules.length}`, enabled: true, createdAt: 'now', ...q } as UserSchedule; addedSchedules.push(s); return s },
      systemJobs: () => []
    }
    const ctrl = buildCardControl(f.deps, () => undefined)
    const personCtx = { personId: dynId, caller: 'mcp:hermes' }

    const created = await ctrl.call('create_profile_project', { name: 'Dyn Freelance', cardType: 'freelance', profileId: 'prof-dyn' }, personCtx)
    expect(created.status).toBe('done')
    const projId = (created as { status: 'done'; result: { id: string } }).result.id

    const chk = await ctrl.call('add_card_check', { cardId: projId, title: 'Build check', type: 'daily', time: '09:30' }, personCtx)
    expect(chk.status).toBe('done')

    actStore.append([{ kind: 'open', cardId: 'L5:sol', level: 'L5', detail: 'Solar' }])
    const actList = await ctrl.call('list_card_activity', {}, personCtx)
    expect(actList.status).toBe('done')
    const ids = (actList as { status: 'done'; result: Array<{ cardId: string }> }).result.map((r) => r.cardId)
    expect(ids).toContain('L5:sol')
  })
})
