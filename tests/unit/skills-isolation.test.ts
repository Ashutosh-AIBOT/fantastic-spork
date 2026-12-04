import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { toolAllowed } from '../../src/main/card-control/registry'
import { skillsUseTools } from '../../src/main/card-control/tools/skills-use'
import { resolveAppCardWithProjects } from '../../src/main/card-control/wire'
import { createCardControl } from '../../src/main/card-control/registry'
import { memoryTools } from '../../src/main/card-control/tools/memory'
import { mcpCardStatus } from '../../src/main/laptop'
import { CARD_TYPES } from '../../src/shared/card-types'

describe('Skill isolation: Browser Use (Profile-only) & Computer Use (Freelancer Coding Project ONLY)', () => {
  const dirs: string[] = []
  const mkDir = (): string => { const d = mkdtempSync(join(tmpdir(), 'guardrails-')); dirs.push(d); return d }
  afterEach(() => { while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true }) })

  it('renames Freelancing Project to Freelancer Coding Project while keeping id freelance intact', () => {
    const entry = CARD_TYPES.find((c) => c.id === 'freelance')
    expect(entry?.folder).toBe('freelancer')
    expect(entry?.label).toBe('💻 Freelancer Coding Project')
  })

  it('allows browser_use_task on Profile cards (L10/L11) and blocks it on ALL L12 project cards', () => {
    const browserTool = { name: 'browser_use_task', cardPack: true }
    expect(toolAllowed(browserTool, { card: { id: 'p10', level: 'L10', path: [] } })).toBe(true)
    expect(toolAllowed(browserTool, { card: { id: 'p11', level: 'L11', path: [] } })).toBe(true)
    expect(toolAllowed(browserTool, { card: { id: 'c1', level: 'L12', path: [], cardType: 'freelance' } })).toBe(false)
    expect(toolAllowed(browserTool, { card: { id: 'c2', level: 'L12', path: [], cardType: 'social_media' } })).toBe(false)
    expect(toolAllowed(browserTool, { card: { id: 'c3', level: 'L12', path: [], cardType: 'saas_startup' } })).toBe(false)
  })

  it('allows computer_use_vscode_task on Freelancer L12 & L0-L11, and blocks it on non-coding L12 cards', () => {
    const compTool = { name: 'computer_use_vscode_task', cardPack: true }
    expect(toolAllowed(compTool, { card: { id: 'c1', level: 'L12', path: [], cardType: 'freelance' } })).toBe(true)
    expect(toolAllowed(compTool, { card: { id: 'c1b', level: 'L12', path: [], cardType: 'freelancer' } })).toBe(true)

    expect(toolAllowed(compTool, { card: { id: 'p10', level: 'L10', path: [] } })).toBe(true)
    expect(toolAllowed(compTool, { card: { id: 'p11', level: 'L11', path: [] } })).toBe(true)
    expect(toolAllowed(compTool, { card: { id: 'c2', level: 'L12', path: [], cardType: 'social_media' } })).toBe(false)
    expect(toolAllowed(compTool, { card: { id: 'c3', level: 'L12', path: [], cardType: 'saas_startup' } })).toBe(false)
    expect(toolAllowed(compTool, { card: { id: 'c4', level: 'L12', path: [], cardType: 'bug_bounty' } })).toBe(false)
  })

  it('isolates and improves per-card guardrail files without cross-card leakage', async () => {
    const dir = mkDir()
    const tools = skillsUseTools(dir)
    const readTool = tools.find((t) => t.name === 'card_guardrails_read')!
    const improveTool = tools.find((t) => t.name === 'card_guardrails_improve')!

    const ctxA = { personId: 'ashutosh', caller: 'mcp:claude', card: { id: 'card-a', level: 'L12' as const, path: [] } }
    const ctxB = { personId: 'ashutosh', caller: 'mcp:claude', card: { id: 'card-b', level: 'L12' as const, path: [] } }

    await improveTool.run({ rule: 'Always run tests before commit' }, ctxA)
    const aRes = (await readTool.run({}, ctxA)) as { content: string }
    const bRes = (await readTool.run({}, ctxB)) as { content: string }

    expect(aRes.content).toContain('Always run tests before commit')
    expect(bRes.content).not.toContain('Always run tests before commit')
  })

  it('resolves unseen L12 project cards via MCP and exposes memory + exclusive computer_use in mcpCardStatus', async () => {
    const resolved = await resolveAppCardWithProjects('proj-coding-1', async () => [
      { id: 'proj-coding-1', name: 'Coding Main', level: 'L12', cardType: 'freelance' }
    ])
    expect(resolved?.level).toBe('L12')
    expect(resolved?.cardType).toBe('freelance')

    const dir = mkDir()
    const memStub = { recall: async () => [], remember: async () => ({ id: 'm1', wing: 'card:proj-coding-1', room: 'general', text: 'ok', createdAt: '' }) }
    const ctrl = createCardControl([
      ...skillsUseTools(dir),
      ...memoryTools({ memory: memStub } as never)
    ], () => undefined)

    const codingStatus = mcpCardStatus(ctrl, 'proj-coding-1', 'L12', 'freelance')
    expect(codingStatus.tools.map((t) => t.name)).toContain('computer_use_vscode_task')
    expect(codingStatus.tools.map((t) => t.name)).toContain('memory_recall')
    expect(codingStatus.tools.map((t) => t.name)).toContain('card_guardrails_read')
    expect(codingStatus.tools.map((t) => t.name)).not.toContain('browser_use_task')

    const socialStatus = mcpCardStatus(ctrl, 'proj-social-1', 'L12', 'social_media')
    expect(socialStatus.tools.map((t) => t.name)).not.toContain('computer_use_vscode_task')
    expect(socialStatus.tools.map((t) => t.name)).not.toContain('browser_use_task')
    expect(socialStatus.tools.map((t) => t.name)).toContain('memory_recall')
  })
})
