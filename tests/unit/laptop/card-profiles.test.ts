import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { a2aCardTools } from '../../../src/main/card-control/tools/a2a-cards'
import type { CardControlDeps } from '../../../src/main/card-control/deps'
import { registerAgentMcp } from '../../../src/main/laptop/agent-bridge'
import { cosmicHermesHome, hermesEnv } from '../../../src/main/laptop/hermes-profile'

const temps: string[] = []
afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true })
})

describe('Single-profile Hermes/OpenClaw card-scoped MCP + bidirectional Xomni tools', () => {
  it('registers scoped --card MCP inside the single cosmic Hermes profile without creating per-card profiles', async () => {
    const fakeHome = mkdtempSync(join(tmpdir(), 'card-single-h-'))
    temps.push(fakeHome)
    mkdirSync(join(fakeHome, '.hermes'), { recursive: true })
    writeFileSync(join(fakeHome, '.hermes', '.env'), 'NVIDIA_API_KEY=test-key\n')
    writeFileSync(join(fakeHome, '.hermes', 'config.yaml'), 'model:\n  default: nvidia/test\n')

    await registerAgentMcp('hermes', 'vp-person-ashutosh', 'proj-abc', {
      home: fakeHome,
      scriptPath: '/app/scripts/cosmic-card-mcp.mjs'
    })

    expect(hermesEnv({}, fakeHome).HERMES_HOME).toBe(cosmicHermesHome(fakeHome))
    const profiles = readdirSync(join(fakeHome, '.hermes', 'profiles'))
    expect(profiles).toEqual(['cosmic'])

    const cfg = readFileSync(join(cosmicHermesHome(fakeHome), 'config.yaml'), 'utf8')
    expect(cfg).toContain('standalone: true')
    expect(cfg).toContain('cosmic_card_proj_abc:')
    expect(cfg).toContain('--card')
    expect(cfg).toContain('proj-abc')
    expect(existsSync(join(cosmicHermesHome(fakeHome), '.env'))).toBe(true)
  })

  it('supports card_agent_report_to_xomni two-way callback', async () => {
    const ask = vi.fn(async () => ({ projectId: 'proj-1', cardName: 'Test', cardType: 'freelance', agent: 'Xomni', answer: 'Ack from Xomni', contextStats: {} }))
    const record = vi.fn(() => ({ ok: true as const, event: {} as never }))
    const deps: CardControlDeps = {
      people: {} as never,
      brief: async () => null,
      projects: { list: async () => [{ id: 'proj-1', name: 'Test', cardType: 'freelance', personId: 'vp-person-ashutosh' } as never], upsert: vi.fn() as never, remove: vi.fn() as never },
      logs: { recent: () => [] },
      activity: { read: () => [], cards: () => [] },
      agents: {} as never,
      laptop: {} as never,
      security: {} as never,
      workshop: {} as never,
      protection: {} as never,
      report: { record, day: () => [], days: () => [], recent: () => [] },
      cardAgents: { ask, act: vi.fn() as never }
    }
    const reportTool = a2aCardTools(deps).find((t) => t.name === 'card_agent_report_to_xomni')!
    const res = await reportTool.run({ projectId: 'proj-1', message: 'Step 1 done', askXomni: true }, { caller: 'mcp:hermes', personId: 'vp-person-ashutosh', card: { id: 'proj-1', level: 'L12', cardType: 'freelance', path: [] } }) as { ok: boolean; xomniReply: { answer: string } }
    expect(res.ok).toBe(true)
    expect(res.xomniReply.answer).toBe('Ack from Xomni')
    expect(record).toHaveBeenCalled()
  })
})
