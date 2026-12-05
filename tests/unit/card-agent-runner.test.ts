// tests/unit/card-agent-runner.test.ts
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

// executeHandoverAndDispatch (via maybeRunFreelancerChatAction's shared chain) reaches out to real
// agent engines (spawns `hermes`/`openclaw` CLIs) and the VS Code dispatcher. Mocked here the same
// way tests/unit/freelancer-step-report.test.ts mocks them, so the test exercises the real routing
// logic without spawning external processes or timing out.
const { registerMcpMock, askEngineMock } = vi.hoisted(() => ({
  registerMcpMock: vi.fn(async () => ({})),
  askEngineMock: vi.fn(async () => 'Hermes is on it.')
}))

vi.mock('../../src/main/laptop/agent-bridge', () => ({
  registerAgentMcp: registerMcpMock,
  askAgentEngine: askEngineMock
}))

vi.mock('../../src/main/card-control/tools/vscode-agent-dispatch', () => ({
  dispatchToVsCodeAgent: vi.fn(async () => ({ ok: true, mode: 'headless', sessionId: 'sess-1' }))
}))

vi.mock('../../src/main/card-control/freelancer-watcher', async () => {
  const actual = await vi.importActual<typeof import('../../src/main/card-control/freelancer-watcher')>('../../src/main/card-control/freelancer-watcher')
  return { ...actual, startFreelancerWatcher: vi.fn() }
})

import { createCardAgentRunner } from '../../src/main/card-control/card-agent-runner'
import { freelancerWorkspaceRoot } from '../../src/main/card-control/freelancer-goals'
import type { DashboardProject } from '../../src/shared/dashboard-contract'

const temps: string[] = []
afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true })
  rmSync(freelancerWorkspaceRoot('proj-ttt'), { recursive: true, force: true })
  vi.restoreAllMocks()
})

function makeProject(overrides: Partial<DashboardProject> = {}): DashboardProject {
  return {
    id: 'proj-ttt', name: 'TicTacToe', level: 'L12', clientName: 'TicTacToe', profileId: 'default',
    teamId: 'system', teamName: 'System', appId: 'app', tokenSource: 'oauth', sourcePreference: 'browser_only',
    sources: [], monitors: [], cardType: 'freelance', createdAt: new Date().toISOString(), ...overrides
  } as DashboardProject
}

describe('createCardAgentRunner.act — freelancer handover', () => {
  it('"assign this task to hermes" (no literal "handover") actually dispatches via executeHandoverAndDispatch, not the Slack-shaped generic action path', async () => {
    const ws = mkdtempSync(join(tmpdir(), 'car-ws-'))
    temps.push(ws)
    const project = makeProject()
    const runner = createCardAgentRunner({
      listProjects: async () => [project],
      monitorStore: undefined as never
    })
    const res = await runner.act!('proj-ttt', 'assign this task to hermes: build a tic-tac-toe game', 'vp-person-ashutosh')
    expect(res.ok).toBe(true)
    expect(res.actionType).not.toBe('send_slack')
    expect(res.reply).toContain('Hermes')
    expect(res.reply).not.toContain('Slack')
  })

  it('a literal "handover to hermes" still works (backward compatible with the old narrower phrasing)', async () => {
    const project = makeProject()
    const runner = createCardAgentRunner({ listProjects: async () => [project], monitorStore: undefined as never })
    const res = await runner.act!('proj-ttt', 'handover to hermes', 'vp-person-ashutosh')
    expect(res.ok).toBe(true)
    expect(res.actionType).toBe('freelancer_handover')
  })

  it('"handover to bob" (unrecognized controller) falls through to the existing generic-action path without crashing', async () => {
    const project = makeProject()
    const runner = createCardAgentRunner({ listProjects: async () => [project], monitorStore: undefined as never })
    const res = await runner.act!('proj-ttt', 'handover to bob', 'vp-person-ashutosh')
    expect(res.ok).toBeDefined() // did not throw
  })
})

describe('createCardAgentRunner.act — synthetic fallback card powers', () => {
  it('a referenced-but-not-yet-real card (synthetic fallback) is not refused with "no powers yet" for a plain capability-listing request', async () => {
    const runner = createCardAgentRunner({ listProjects: async () => [], monitorStore: undefined as never })
    const res = await runner.act!('world-news', 'what can you do here', 'vp-person-ashutosh')
    expect(res.reply.toLowerCase()).not.toContain('no powers yet')
  })

  it('a referenced-but-not-yet-real card (synthetic fallback) is not refused with "no powers yet" for a gated action request (chat-only query)', async () => {
    const runner = createCardAgentRunner({ listProjects: async () => [], monitorStore: undefined as never })
    const res = await runner.act!('world-news', '/ask what is happening here', 'vp-person-ashutosh')
    expect(res.reply.toLowerCase()).not.toContain('no powers yet')
  })
})
