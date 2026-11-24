import { describe, expect, it } from 'vitest'
import { useSpecialCardUi } from '../../src/renderer/src/lib/special-card-ui'
import { WORKSPACE_BASE_ROWS } from '../../src/renderer/src/components/workspace-card'
import { IDENTITY_BASE_ROWS } from '../../src/renderer/src/components/identity-card'

describe('Workspace Card & Planet-User-Identity Card', () => {
  it('manages special card state transitions cleanly', () => {
    useSpecialCardUi.getState().closeSpecialCard()
    expect(useSpecialCardUi.getState().activeKind).toBeNull()

    useSpecialCardUi.getState().openWorkspaceCard('xomni')
    expect(useSpecialCardUi.getState().activeKind).toBe('workspace')
    expect(useSpecialCardUi.getState().activeTab).toBe('xomni')

    useSpecialCardUi.getState().openIdentityCard('workspaces')
    expect(useSpecialCardUi.getState().activeKind).toBe('identity')
    expect(useSpecialCardUi.getState().activeTab).toBe('workspaces')

    useSpecialCardUi.getState().closeSpecialCard()
    expect(useSpecialCardUi.getState().activeKind).toBeNull()
  })

  it('defines dedicated rows for Workspace Card and Identity Card', () => {
    expect(WORKSPACE_BASE_ROWS.map((r) => r.id)).toEqual(['overview', 'xomni'])
    expect(IDENTITY_BASE_ROWS.map((r) => r.id)).toEqual(['overview', 'home', 'workspaces', 'companies', 'xomni'])
  })
})
