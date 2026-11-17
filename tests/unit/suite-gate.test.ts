import { describe, expect, it } from 'vitest'
import { isSuiteOn, suiteOfSelection } from '../../src/cards-collection/freelancer/renderer/workspace-content/suite-gate'

const project = (powers?: Record<string, { enabled: boolean; addedAt: string; status: string }>) => ({ id: 'p', name: 'P', sources: [{ id: 'src-1', platform: 'teams', workspaceName: 'T' }], powers }) as never
const nav = (openGroup: string, selection: string | null) => ({ openGroup, selection }) as never

describe('suite gate', () => {
  it('an older card without powers keeps every suite', () => {
    expect(isSuiteOn(project(undefined), 'slack')).toBe(true)
  })
  it('a card with powers needs the suite switched on', () => {
    expect(isSuiteOn(project({}), 'slack')).toBe(false)
    expect(isSuiteOn(project({ slack: { enabled: true, addedAt: 'n', status: 'added' } }), 'slack')).toBe(true)
    expect(isSuiteOn(project({ slack: { enabled: false, addedAt: 'n', status: 'added' } }), 'slack')).toBe(false)
  })
  it('the live page stays open; channels and the agent belong to the suite', () => {
    expect(suiteOfSelection(nav('slack', null), project())).toBeNull()
    expect(suiteOfSelection(nav('slack', 'c:team:C1'), project())).toBe('slack')
    expect(suiteOfSelection(nav('slack', 'c:preset:claude'), project())).toBeNull()
    expect(suiteOfSelection(nav('xomni', 'm:social:src-1'), project())).toBe('teams')
    expect(suiteOfSelection(nav('xomni', 'm:project'), project())).toBeNull()
    expect(suiteOfSelection(nav('info', null), project())).toBeNull()
  })
})
