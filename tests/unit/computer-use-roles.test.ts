import { describe, expect, it } from 'vitest'
import { createCardControl } from '../../src/main/card-control/registry'
import { skillsUseTools } from '../../src/main/card-control/tools/skills-use'
import { CARD_LEVEL_IDS } from '../../src/shared/card-levels'
import { resolveRolePolicy } from '../../src/shared/card-roles'
import type { ToolContext } from '../../src/main/card-control/types'

describe('Computer Use across L0-L11 & Freelancer L12', () => {
  it('enables Computer Use for L0 (no card), every L1-L11 card, and Freelancer L12', () => {
    expect(resolveRolePolicy(undefined).canUseComputerUse).toBe(true)
    for (const level of CARD_LEVEL_IDS) {
      if (level === 'L12') continue
      expect(resolveRolePolicy({ id: `card-${level}`, level }).canUseComputerUse).toBe(true)
    }
    expect(resolveRolePolicy({ id: 'free-1', level: 'L12', cardType: 'freelancer' }).canUseComputerUse).toBe(true)
    expect(resolveRolePolicy({ id: 'saas-1', level: 'L12', cardType: 'saas_startup' }).canUseComputerUse).toBe(false)
  })

  it('exposes computer_use_* MCP tools to L1-L11 and Freelancer L12, and hides them on non-coding L12', () => {
    const control = createCardControl(skillsUseTools(), () => undefined)
    for (const level of CARD_LEVEL_IDS) {
      if (level === 'L12') continue
      const names = control.listFor({ card: { id: `c-${level}`, level, path: [] } }).map((t) => t.name)
      expect(names).toContain('computer_use_status')
      expect(names).toContain('computer_use_toggle')
      expect(names).toContain('computer_use_action')
    }
    const freeNames = control.listFor({ card: { id: 'f-1', level: 'L12', cardType: 'freelancer', path: [] } }).map((t) => t.name)
    expect(freeNames).toContain('computer_use_action')

    const saasNames = control.listFor({ card: { id: 's-1', level: 'L12', cardType: 'saas_startup', path: [] } }).map((t) => t.name)
    expect(saasNames).not.toContain('computer_use_action')
  })

  it('rejects non-allowlisted computer_use_action tool names', async () => {
    const tools = skillsUseTools()
    const actionTool = tools.find((t) => t.name === 'computer_use_action')!
    const ctx: ToolContext = { caller: 'hermes', personId: 'vp-person-ashutosh', card: { id: 'home', level: 'L11', path: [] } }
    await expect(actionTool.run({ action: 'rm_rf_everything' }, ctx)).rejects.toThrow('Unsupported')
  })
})
