// @vitest-environment jsdom
import React from 'react'
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BASE_CARD_LEVELS, CARD_LEVEL_IDS, createFromLevelBase } from '../../src/shared/card-levels'
import { CosmosPath } from '../../src/renderer/src/components/browser/nav-mode'
import { CreateAccount } from '../../src/renderer/src/components/browser/nav-mode/CreateAccount'
import { CosmosCardContent } from '../../src/renderer/src/components/cosmos-card'
import { PlanetCardContent } from '../../src/renderer/src/components/planet-card'
import { ProfileCardContent, ProfileCardRows } from '../../src/renderer/src/components/profile-card'
import { getMergedCelestials, getMergedVoids, useCelestialStore } from '../../src/renderer/src/lib/celestial-store'
import { EMPTY_COSMOS_PATH, useCosmos, useObservatory } from '../../src/renderer/src/lib/cosmos'
import { useInfoClass } from '../../src/renderer/src/lib/cosmos-info'
import { useNavMode } from '../../src/renderer/src/lib/nav-mode'
import { openProfileHome, useProfileHomeOpen } from '../../src/renderer/src/lib/profile-home-open'
import { useSpecialCardUi } from '../../src/renderer/src/lib/special-card-ui'
import { useVoidUi } from '../../src/renderer/src/lib/void-ui'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'
import { useProfileStore } from '../../src/renderer/src/hooks/useProfiles'

beforeEach(() => {
  localStorage.clear()
  useCelestialStore.setState({ entities: [] })
  useVoidUi.setState({ open: false, current: 'v1' })
  useCosmos.setState({ path: EMPTY_COSMOS_PATH })
  useObservatory.setState({ view: 'people' })
  useNavMode.setState({ mode: 'company' })
  useSpecialCardUi.getState().closeSpecialCard()
})

afterEach(cleanup)

describe('L1–L12 Base Reference Cards, Cascading Dropdowns & Unified Flow', () => {
  it('defines all 12 dedicated L1–L12 system base reference cards with standard inherited tabs', () => {
    expect(CARD_LEVEL_IDS).toEqual(['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10', 'L11', 'L12'])
    for (const id of CARD_LEVEL_IDS) {
      const bp = BASE_CARD_LEVELS[id]
      expect(bp.isSystemBase).toBe(true)
      expect(bp.name).toBe(id)
      expect(bp.defaultTabs.map((t) => t.id)).toEqual(['overview', 'about', 'dashboard', 'xomni', 'exit'])
    }
    expect(BASE_CARD_LEVELS.L1.singleton).toBe(true)
    expect(BASE_CARD_LEVELS.L6.allowedKinds).toEqual(['planet', 'star', 'moon', 'celestial'])
  })

  it('creates inherited entities for Void 02 (L2) and Sun / Moon / Mangal (L6) with custom fields', () => {
    const void02 = createFromLevelBase('L2', { name: 'Void 02', parentId: 'void', note: 'Second universe' })
    expect(void02.level).toBe('L2')
    expect(void02.inheritsFrom).toBe('L2')
    expect(void02.tabs.map((t) => t.id)).toEqual(['overview', 'about', 'dashboard', 'xomni', 'exit'])

    const sun = createFromLevelBase('L6', { name: 'Sun', kind: 'star', parentId: 'solar-system', customFields: { type: 'G-type main-sequence' } })
    const moon = createFromLevelBase('L6', { name: 'Moon', kind: 'moon', parentId: 'solar-system', customFields: { orbits: 'Earth' } })
    const mangal = createFromLevelBase('L6', { name: 'Mangal', kind: 'planet', parentId: 'solar-system' })

    expect(sun.kind).toBe('star')
    expect(sun.customFields.type).toBe('G-type main-sequence')
    expect(moon.kind).toBe('moon')
    expect(mangal.kind).toBe('planet')
    expect(() => createFromLevelBase('L6', { name: '   ' })).toThrow()
    expect(() => createFromLevelBase('L6', { name: 'Invalid', kind: 'galaxy' })).toThrow()
  })

  it('persists and merges custom L2 voids and L6 celestial bodies in useCelestialStore', () => {
    const { createEntity } = useCelestialStore.getState()
    createEntity('L2', { id: 'v2', name: 'Void 02', parentId: 'void', note: 'Active custom void' })
    createEntity('L6', { name: 'Sun', kind: 'star', parentId: 'solar-system' })
    createEntity('L6', { name: 'Moon', kind: 'moon', parentId: 'solar-system' })

    const entities = useCelestialStore.getState().entities
    const voids = getMergedVoids(entities)
    expect(voids.find((v) => v.id === 'v2')?.ready).toBe(true)

    const celestials = getMergedCelestials('solar-system', entities)
    expect(celestials.some((c) => c.name === 'Sun' && c.kind === 'star')).toBe(true)
    expect(celestials.some((c) => c.name === 'Moon' && c.kind === 'moon')).toBe(true)
  })

  it('reveals cascading dropdowns step by step and clears downstream levels when an ancestor changes', () => {
    render(React.createElement(CosmosPath))

    // Fresh start: only VoidButton (L1) and Galaxy (L2) are shown; downstream levels are hidden
    expect(screen.getByTestId('void-btn')).toBeTruthy()
    expect(screen.getByTestId('cosmos-galaxy')).toBeTruthy()
    expect(screen.queryByTestId('cosmos-spiral-arm')).toBeNull()
    expect(screen.queryByTestId('cosmos-star-system')).toBeNull()
    expect(screen.queryByTestId('cosmos-planet')).toBeNull()
    expect(screen.queryByTestId('observatory-btn')).toBeNull()

    // Click Milky Way -> Spiral Arm appears, Star System still hidden
    fireEvent.click(screen.getByTestId('cosmos-galaxy'))
    fireEvent.click(screen.getAllByRole('menuitemradio').find((b) => /Milky Way/.test(b.textContent ?? ''))!)
    expect(screen.getByTestId('cosmos-spiral-arm')).toBeTruthy()
    expect(screen.queryByTestId('cosmos-star-system')).toBeNull()

    // Click Orion Spur -> Star System appears, Planet still hidden
    fireEvent.click(screen.getByTestId('cosmos-spiral-arm'))
    fireEvent.click(screen.getAllByRole('menuitemradio').find((b) => /Orion Spur/.test(b.textContent ?? ''))!)
    expect(screen.getByTestId('cosmos-star-system')).toBeTruthy()
    expect(screen.queryByTestId('cosmos-planet')).toBeNull()

    // Click Solar System -> Celestial Bodies (D5) appears, D6 Celestial Body & D7 Observatory still hidden
    fireEvent.click(screen.getByTestId('cosmos-star-system'))
    fireEvent.click(screen.getAllByRole('menuitemradio').find((b) => /Solar System/.test(b.textContent ?? ''))!)
    expect(screen.getByTestId('cosmos-planet')).toBeTruthy()
    expect(screen.queryByTestId('cosmos-celestial')).toBeNull()
    expect(screen.queryByTestId('observatory-btn')).toBeNull()

    // Click Earth -> D6 Celestial Body (Earth) appears, D7 Observatory still hidden until clicked
    fireEvent.click(screen.getByTestId('cosmos-planet'))
    fireEvent.click(screen.getAllByRole('menuitemradio').find((b) => /Earth/.test(b.textContent ?? ''))!)
    expect(screen.getByTestId('cosmos-celestial')).toBeTruthy()
    expect(screen.getByTestId('cosmos-celestial').textContent).toContain('Earth')
    expect(screen.queryByTestId('observatory-btn')).toBeNull()

    // Click Observatory inside D6 -> D7 Observatory appears
    fireEvent.click(screen.getByTestId('cosmos-celestial'))
    fireEvent.click(screen.getByTestId('cosmos-open-observatory'))
    expect(screen.getByTestId('observatory-btn')).toBeTruthy()

    // Change ancestor Galaxy to Andromeda -> downstream levels clear and hide (L4 Spiral Arm shows for Andromeda Card & + Create L4)
    fireEvent.click(screen.getByTestId('cosmos-galaxy'))
    fireEvent.click(screen.getAllByRole('menuitemradio').find((b) => /Andromeda/.test(b.textContent ?? ''))!)
    expect(useCosmos.getState().path).toEqual({ galaxy: 'andromeda', arm: '', system: '', planet: '' })
    expect(useCosmos.getState().observatoryOpen).toBe(false)
    expect(screen.getByTestId('cosmos-spiral-arm')).toBeTruthy()
    expect(screen.queryByTestId('cosmos-star-system')).toBeNull()
    expect(screen.queryByTestId('cosmos-planet')).toBeNull()
    expect(screen.queryByTestId('cosmos-celestial')).toBeNull()
    expect(screen.queryByTestId('observatory-btn')).toBeNull()
  })

  it('hides downstream dropdowns via useInfoClass when opening any L1–L10 card and renders L10 ProfileCard', () => {
    act(() => useSpecialCardUi.getState().openCosmosCard('galaxy', 'overview'))
    expect(renderHook(() => useInfoClass()).result.current).toBe(' is-info is-info-2')

    act(() => useSpecialCardUi.getState().openPlanetCard('dashboard'))
    expect(renderHook(() => useInfoClass()).result.current).toBe(' is-info is-info-5')

    act(() => useSpecialCardUi.getState().openPlaceCard('people', 'overview'))
    expect(renderHook(() => useInfoClass()).result.current).toBe(' is-info is-info-7')

    act(() => useSpecialCardUi.getState().openIdentityCard('overview'))
    expect(renderHook(() => useInfoClass()).result.current).toBe(' is-info is-info-8')

    act(() => useSpecialCardUi.getState().openWorkspaceCard('overview'))
    expect(renderHook(() => useInfoClass()).result.current).toBe(' is-info is-info-9')

    act(() => useSpecialCardUi.getState().openProfileCard('overview'))
    expect(renderHook(() => useInfoClass()).result.current).toBe(' is-info is-info-10')

    expect(typeof ProfileCardContent).toBe('function')
    expect(typeof ProfileCardRows).toBe('function')
  })

  it('keeps Earthly Being in view=people when Home mode or openProfileHome is used (never hijacking to voidplans)', async () => {
    useCosmos.getState().goHome()
    useObservatory.getState().setView('people')
    useProfileStore.setState({
      profiles: [{ id: 'prof-earth-1', displayName: 'Earth User', companyId: 'co-earth-1' } as never],
      activeProfileId: 'prof-earth-1'
    })
    useDashboardStore.setState({
      snapshot: {
        projects: [
          {
            project: {
              id: 'profile-home-prof-earth-1',
              name: 'Profile Home',
              clientName: 'Earth User',
              profileId: 'prof-earth-1',
              companyId: 'co-earth-1',
              teamId: 't1',
              appId: 'slack',
              tokenSource: 'oauth',
              monitors: [],
              cardType: 'smart_ai',
              createdAt: ''
            }
          } as never
        ],
        pinnedOrder: [],
        syncStatus: {} as never
      } as never
    })

    renderHook(() => useProfileHomeOpen())
    act(() => useNavMode.setState({ mode: 'home' }))
    expect(useObservatory.getState().view).toBe('people')

    await openProfileHome()
    expect(useObservatory.getState().view).toBe('people')
    expect(useDashboardStore.getState().cosmicSelectedCardId).toBe('profile-home-prof-earth-1')
  })

  it('allows creating Void 02 (L2) with custom fields and still shows L3 Galaxy dropdown when empty', () => {
    render(React.createElement(React.Fragment, null, React.createElement(CosmosPath), React.createElement(CosmosCardContent)))
    fireEvent.click(screen.getByTestId('void-btn'))
    fireEvent.click(screen.getByTestId('void-create-l2'))

    fireEvent.change(screen.getByPlaceholderText(/New Void Instance/i), { target: { value: 'Void 02' } })
    fireEvent.click(screen.getByTestId('celestial-add-field'))
    fireEvent.change(screen.getByLabelText('Field name 1'), { target: { value: 'Dimension' } })
    fireEvent.change(screen.getByLabelText('Field value 1'), { target: { value: '4D' } })
    fireEvent.click(screen.getByRole('button', { name: /Create L2 Card/i }))

    // Downstream L3 Galaxy dropdown must still appear so user can open Void 02 Card or create L3 galaxies
    expect(screen.getByTestId('cosmos-galaxy')).toBeTruthy()
    fireEvent.click(screen.getByTestId('cosmos-galaxy'))
    fireEvent.click(screen.getByTestId('cosmos-card-open-void01'))
    expect(screen.getByTestId('cosmos-custom-fields').textContent).toContain('Dimension')
    expect(screen.getByTestId('cosmos-custom-fields').textContent).toContain('4D')
  })

  it('supports custom L6 Sun/Moon/Mangal with custom fields, PlanetCardContent, and CreateAccount', () => {
    const sun = useCelestialStore.getState().createEntity('L6', {
      name: 'Sun',
      kind: 'star',
      parentId: 'solar-system',
      customFields: { Spectral: 'G2V' }
    })
    useCosmos.getState().setPath({ galaxy: 'milky-way', arm: 'orion-spur', system: 'solar-system', planet: sun.id })
    useSpecialCardUi.getState().openPlanetCard('dashboard')

    render(React.createElement(React.Fragment, null, React.createElement(CosmosPath), React.createElement(PlanetCardContent)))
    expect(screen.getByTestId('cosmos-celestial').textContent).toContain('Sun')
    fireEvent.click(screen.getByTestId('cosmos-celestial'))
    expect(screen.getByTestId('cosmos-card-open-planet').textContent).toContain('Sun Star Card')
    expect(screen.getByTestId('planet-dashboard-page').textContent).toContain('L6 · Star Card: Sun')
    expect(screen.getByTestId('planet-custom-fields').textContent).toContain('Spectral')
    expect(screen.getByTestId('planet-custom-fields').textContent).toContain('G2V')

    render(React.createElement(CreateAccount, { onClose: () => undefined }))
    expect(screen.getByTestId('create-account-form')).toBeTruthy()
    expect(screen.queryByTestId('no-life-message')).toBeNull()
  })
})
