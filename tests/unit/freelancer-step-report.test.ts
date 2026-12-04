import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

const { registerMcpMock, askEngineMock, wakeWatcherMock } = vi.hoisted(() => ({
  registerMcpMock: vi.fn(async () => ({})),
  askEngineMock: vi.fn(async () => 'resumed'),
  wakeWatcherMock: vi.fn(async () => ({ reviewed: true, status: 'done', testsOk: true, browserOk: true }))
}))

vi.mock('../../src/main/laptop/agent-bridge', () => ({
  registerAgentMcp: registerMcpMock,
  askAgentEngine: askEngineMock
}))

vi.mock('../../src/main/card-control/freelancer-watcher', async () => {
  const actual = await vi.importActual<typeof import('../../src/main/card-control/freelancer-watcher')>('../../src/main/card-control/freelancer-watcher')
  return {
    ...actual,
    startFreelancerWatcher: vi.fn(),
    wakeWatcher: wakeWatcherMock
  }
})

import { createCardAgentRunner } from '../../src/main/card-control/card-agent-runner'
import { cuaCoordinator } from '../../src/main/card-control/cua-coordinator'
import { freelancerWorkspaceRoot, initFreelancerGoals, readFreelancerGoals } from '../../src/main/card-control/freelancer-goals'
import { createCardControl } from '../../src/main/card-control/registry'
import { freelancerGoalsTools } from '../../src/main/card-control/tools/freelancer-goals-tools'
import type { CardControlDeps } from '../../src/main/card-control/deps'
import type { ToolContext } from '../../src/main/card-control/types'

const createdCards = ['proj-step-rep-1', 'proj-step-rep-2', 'proj-runner-1']
const temps: string[] = []

afterEach(() => {
  for (const id of createdCards) {
    cuaCoordinator.finishSession(id)
    rmSync(freelancerWorkspaceRoot(id), { recursive: true, force: true })
  }
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true })
  vi.clearAllMocks()
})

function makeDeps(cardType = 'freelancer'): CardControlDeps {
  return {
    people: { get: vi.fn(), setValue: vi.fn(), addEntry: vi.fn(), updateEntry: vi.fn(), removeEntry: vi.fn() } as never,
    brief: async () => null,
    projects: {
      list: async () => createdCards.map((id) => ({ id, name: `Card ${id}`, cardType: cardType as never, personId: 'vp-person-ashutosh' } as never)),
      upsert: vi.fn() as never,
      remove: vi.fn() as never
    },
    logs: { recent: () => [] },
    activity: { read: () => [], cards: () => [] },
    agents: { status: vi.fn() as never, syncProfile: vi.fn() as never },
    laptop: {} as never,
    security: {} as never,
    workshop: {} as never,
    protection: {} as never,
    report: { record: vi.fn(() => ({ ok: true as const, event: {} as never })), day: () => [], days: () => [], recent: () => [] }
  }
}

describe('freelancer_step_report, handover & card-agent-runner', () => {
  it('freelancer_step_report notifies controller, records goals.json, and wakes watcher on ready_for_review', async () => {
    const ws = mkdtempSync(join(tmpdir(), 'fsr-ws-'))
    temps.push(ws)
    initFreelancerGoals({
      cardId: 'proj-step-rep-1', cardName: 'StepReport App', workspacePath: ws,
      requirementsText: 'Req', steps: ['Build API', 'Add UI'], controller: 'Hermes'
    })

    const deps = makeDeps('freelancer')
    const ctrl = createCardControl(freelancerGoalsTools(deps), () => undefined)
    const ctx: ToolContext = { caller: 'mcp:opencode', personId: 'vp-person-ashutosh', card: { id: 'proj-step-rep-1', level: 'L12', cardType: 'freelancer', path: [] } }

    const res = await ctrl.call('freelancer_step_report', {
      stepId: 'step_1', status: 'ready_for_review', summary: 'API implemented & tests green', reportedBy: 'opencode'
    }, ctx)
    expect(res.status).toBe('done')
    if (res.status !== 'done') throw new Error('expected done')
    expect(res.result).toMatchObject({ ok: true, controller: 'Hermes' })
    expect(wakeWatcherMock).toHaveBeenCalledWith('proj-step-rep-1', expect.objectContaining({ stepId: 'step_1' }))
    expect(readFreelancerGoals('proj-step-rep-1')?.steps[0]?.status).toBe('ready_for_review')
    expect(cuaCoordinator.getState().a2aFeed[0]?.toLabel).toContain('Hermes')

    const blocked = await ctrl.call('freelancer_step_report', {
      stepId: 'step_2', status: 'blocked', summary: 'Missing API key'
    }, ctx)
    expect(blocked.status).toBe('done')
    expect(readFreelancerGoals('proj-step-rep-1')?.steps[1]?.status).toBe('blocked')
  })

  it('blocks freelancer_step_report on non-freelancer cards', async () => {
    const ctrl = createCardControl(freelancerGoalsTools(makeDeps('saas_startup')), () => undefined)
    const ctx: ToolContext = { caller: 'mcp:opencode', personId: 'vp-person-ashutosh', card: { id: 'proj-step-rep-1', level: 'L12', cardType: 'saas_startup', path: [] } }
    const res = await ctrl.call('freelancer_step_report', { stepId: 'step_1', status: 'ready_for_review' }, ctx)
    expect(res.status).toBe('error')
    expect((res as { error: string }).error).toContain('out_of_scope')
  })

  it('freelancer_handover_controller registers scoped MCP and pings new controller while keeping VS Code alive', async () => {
    const ws = mkdtempSync(join(tmpdir(), 'fhc-ws-'))
    temps.push(ws)
    initFreelancerGoals({
      cardId: 'proj-step-rep-2', cardName: 'Handover App', workspacePath: ws,
      requirementsText: 'Req', steps: ['Step 1'], controller: 'Xomni'
    })
    const ctrl = createCardControl(freelancerGoalsTools(makeDeps('freelancer')), () => undefined)
    const ctx: ToolContext = { caller: 'sidebar', personId: 'vp-person-ashutosh', card: { id: 'proj-step-rep-2', level: 'L12', cardType: 'freelancer', path: [] } }

    const res = await ctrl.call('freelancer_handover_controller', { controller: 'Hermes' }, ctx)
    expect(res.status).toBe('done')
    if (res.status !== 'done') throw new Error('expected done')
    expect(res.result).toMatchObject({ mcpRegistered: true, resumedController: 'Hermes', vscodePreservedAlive: true })
    expect(registerMcpMock).toHaveBeenCalledWith('hermes', 'vp-person-ashutosh', 'proj-step-rep-2')
    expect(askEngineMock).toHaveBeenCalledWith('hermes', expect.stringContaining('Handover App'), 'vp-person-ashutosh', expect.objectContaining({ cardId: 'proj-step-rep-2', workspacePath: ws }))
  })

  it('card-agent-runner handles freelancer init goals & handover via act()', async () => {
    const ws = mkdtempSync(join(tmpdir(), 'runner-ws-'))
    temps.push(ws)
    const runner = createCardAgentRunner({
      listProjects: async () => [{ id: 'proj-runner-1', name: 'Runner Free', level: 'L12', cardType: 'freelance', clientName: 'Acme', profileId: 'p1', teamId: 't1', teamName: 'Acme', appId: 'slack', tokenSource: 'oauth', sourcePreference: 'browser_only', sources: [], monitors: [], powers: {}, createdAt: '' }],
      monitorStore: {} as never
    })
    const initRes = await runner.act!('proj-runner-1', `init goals workspace=${ws} steps=Scaffold|Tests`, 'vp-person-ashutosh')
    expect(initRes.actionType).toBe('freelancer_init_goals')
    expect(readFreelancerGoals('proj-runner-1')?.steps).toHaveLength(2)

    const handRes = await runner.act!('proj-runner-1', 'handover to OpenClaw', 'vp-person-ashutosh')
    expect(handRes.actionType).toBe('freelancer_handover')
    expect(readFreelancerGoals('proj-runner-1')?.activeController).toBe('OpenClaw')
  })
})
