import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCardControl } from '../../src/main/card-control/registry'
import { freelancerHarnessTools } from '../../src/main/card-control/tools/freelancer-harness'
import type { CardControlDeps } from '../../src/main/card-control/deps'
import type { ToolContext } from '../../src/main/card-control/types'

const temps: string[] = []
afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true })
  vi.restoreAllMocks()
})

function makeDeps(cardType = 'freelancer'): CardControlDeps {
  return {
    people: { get: vi.fn(), setValue: vi.fn(), addEntry: vi.fn(), updateEntry: vi.fn(), removeEntry: vi.fn() } as never,
    brief: async () => null,
    projects: {
      list: async () => [{ id: 'proj-free-1', name: 'Dev Freelancing', cardType: cardType as never, personId: 'vp-person-ashutosh' } as never],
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
    report: { record: vi.fn(() => ({ ok: true as const, event: {} as never })), day: () => [], days: () => [], recent: () => [] },
    cardAgents: {
      ask: vi.fn(async () => ({ projectId: 'proj-free-1', cardName: 'Dev Freelancing', cardType: 'freelancer', agent: 'Chérie', answer: 'Slack #client: Please ship login fix', contextStats: {} })),
      act: vi.fn(async () => ({ projectId: 'proj-free-1', cardName: 'Dev Freelancing', ok: true, reply: 'Sent to #client', actionType: 'reply' }))
    }
  }
}

describe('freelancerHarnessTools', () => {
  it('blocks non-freelancer cards and reads Slack/Teams/WhatsApp on the Freelancer L12 card', async () => {
    const nonFreeCtx: ToolContext = { caller: 'test', personId: 'vp-person-ashutosh', card: { id: 'proj-other', level: 'L12', cardType: 'saas_startup', path: [] } }
    const badDeps = makeDeps('saas_startup')
    const badTools = freelancerHarnessTools(badDeps)
    await expect(badTools[0].run({ projectId: 'proj-free-1' }, nonFreeCtx)).rejects.toThrow('Freelancer Coding Project')

    const okCtx: ToolContext = { caller: 'test', personId: 'vp-person-ashutosh', card: { id: 'proj-free-1', level: 'L12', cardType: 'freelancer', path: [] } }
    const deps = makeDeps('freelancer')
    const tools = freelancerHarnessTools(deps)
    const res = await tools[0].run({ projectId: 'proj-free-1' }, okCtx) as { answer: string }
    expect(res.answer).toContain('Slack #client')
  })

  it('queues freelancer_reply_channel once in ApprovalQueue and sends on approval without double-gating', async () => {
    const ctx: ToolContext = { caller: 'mcp:hermes', personId: 'vp-person-ashutosh', card: { id: 'proj-free-1', level: 'L12', cardType: 'freelancer', path: [] } }
    const deps = makeDeps('freelancer')
    const ctrl = createCardControl(freelancerHarnessTools(deps), () => undefined)

    const queued = await ctrl.call('freelancer_reply_channel', { projectId: 'proj-free-1', channel: '#client', draft: 'Shipping today!' }, ctx)
    expect(queued.status).toBe('queued')
    expect(deps.cardAgents?.act).not.toHaveBeenCalled()
    if (queued.status !== 'queued') throw new Error('expected queued')

    const decided = await ctrl.decide(queued.approvalId, true)
    expect(decided.decision).toBe('approved')
    expect(decided.outcome?.ok).toBe(true)
    expect(deps.cardAgents?.act).toHaveBeenCalledTimes(1)
  })

  it('rejects L11 projectId targeting a non-freelancer card', async () => {
    const l11Ctx: ToolContext = { caller: 'mcp:hermes', personId: 'vp-person-ashutosh', card: { id: 'vp-ashutosh-card-profilehome', level: 'L11', path: [] } }
    const badDeps = makeDeps('saas_startup')
    const tools = freelancerHarnessTools(badDeps)
    await expect(tools[0].run({ projectId: 'proj-free-1' }, l11Ctx)).rejects.toThrow('Freelancer Coding Project')
  })

  it('runs freelancer_coding_harness only on Freelancer L12 card and rejects unsafe verifyCommand', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fh-ws-'))
    temps.push(dir)
    const ctx: ToolContext = { caller: 'test', personId: 'vp-person-ashutosh', card: { id: 'proj-free-1', level: 'L12', cardType: 'freelancer', path: [] } }
    const deps = makeDeps('freelancer')
    const harnessTool = freelancerHarnessTools(deps)[2]

    await expect(harnessTool.run({ projectId: 'proj-free-1', workspacePath: dir, plan: 'Build auth', verifyCommand: 'rm -rf /' }, ctx)).rejects.toThrow('verifyCommand')

    const res = await harnessTool.run({ projectId: 'proj-free-1', workspacePath: dir, plan: 'Build auth' }, ctx) as { status: string; waylandEnv: string }
    expect(res.status).toBe('dispatched')
    expect(res.waylandEnv).toBe('CUA_DRIVER_RS_ENABLE_WAYLAND=1')
  })
})
