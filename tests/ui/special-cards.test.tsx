import { describe, expect, it } from 'vitest'
import { useSpecialCardUi } from '../../src/renderer/src/lib/special-card-ui'
import { WORKSPACE_BASE_ROWS } from '../../src/renderer/src/components/workspace-card'
import { IDENTITY_BASE_ROWS } from '../../src/renderer/src/components/identity-card'
import { PLANET_ROWS } from '../../src/renderer/src/components/planet-card'
import { PLACE_META } from '../../src/renderer/src/components/place-card'
import { COSMOS_ROWS, COSMOS_LEVEL_META } from '../../src/renderer/src/components/cosmos-card'

describe('Workspace, Identity, Planet, Place & Cosmos Cards', () => {
  it('manages special card state transitions cleanly', () => {
    useSpecialCardUi.getState().closeSpecialCard()
    expect(useSpecialCardUi.getState().activeKind).toBeNull()

    useSpecialCardUi.getState().openWorkspaceCard('xomni')
    expect(useSpecialCardUi.getState().activeKind).toBe('workspace')

    useSpecialCardUi.getState().openIdentityCard('workspaces')
    expect(useSpecialCardUi.getState().activeKind).toBe('identity')

    useSpecialCardUi.getState().openPlanetCard('about')
    expect(useSpecialCardUi.getState().activeKind).toBe('planet')

    useSpecialCardUi.getState().openPlaceCard('plans63', 'overview')
    expect(useSpecialCardUi.getState().activeKind).toBe('place')
    expect(useSpecialCardUi.getState().placeId).toBe('plans63')

    for (const lvl of ['void', 'galaxy', 'arm', 'system'] as const) {
      useSpecialCardUi.getState().openCosmosCard(lvl, 'overview')
      expect(useSpecialCardUi.getState().activeKind).toBe('cosmos')
      expect(useSpecialCardUi.getState().cosmosLevel).toBe(lvl)
    }

    useSpecialCardUi.getState().closeSpecialCard()
    expect(useSpecialCardUi.getState().activeKind).toBeNull()
  })

  it('defines dedicated rows for Workspace, Identity, Planet, all 7 Places, and Cosmos levels', () => {
    expect(WORKSPACE_BASE_ROWS.map((r) => r.id)).toEqual(['overview', 'xomni'])
    expect(IDENTITY_BASE_ROWS.map((r) => r.id)).toEqual(['overview', 'home', 'workspaces', 'companies', 'xomni'])
    expect(PLANET_ROWS.map((r) => r.id)).toEqual(['dashboard', 'growth', 'about', 'xomni', 'identities'])
    expect(PLACE_META.map((p) => p.id)).toEqual(['people', 'system', 'xomni', 'business', 'voidplans', 'starbusiness', 'plans63'])
    expect(COSMOS_ROWS.map((r) => r.id)).toEqual(['overview', 'details', 'xomni'])
    expect(Object.keys(COSMOS_LEVEL_META)).toEqual(['void', 'galaxy', 'arm', 'system'])
  })
})
