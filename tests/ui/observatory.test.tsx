// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CosmosPath } from '../../src/renderer/src/components/browser/nav-mode'
import { useCosmos, useObservatory } from '../../src/renderer/src/lib/cosmos'
import { usePeople } from '../../src/renderer/src/lib/people'
import { useSpecialCardUi } from '../../src/renderer/src/lib/special-card-ui'
import { useWorld } from '../../src/renderer/src/lib/world'
import { HOME_PATH } from '../../src/shared/cosmos'
import { useNavChain } from '../../src/renderer/src/lib/nav-chain'

beforeEach(() => {
  localStorage.clear()
  useCosmos.setState({ path: HOME_PATH, observatoryOpen: true }); useNavChain.setState({ depth: 4 })
  useObservatory.setState({ view: 'people' })
  usePeople.setState({ people: [{ id: 'p1', name: 'Ashutosh', planetId: 'earth', createdAt: '' }], activeId: 'p1', loaded: true })
  useSpecialCardUi.getState().closeSpecialCard()
})
afterEach(cleanup)
const choose = (id: string): void => { fireEvent.click(screen.getByTestId('observatory-btn')); fireEvent.click(screen.getByTestId(`observatory-${id}`)) }
const pickIn = (button: string, name: RegExp): void => { fireEvent.click(screen.getByTestId(button)); fireEvent.click(screen.getAllByRole('menuitemradio').find((b) => name.test(b.textContent ?? ''))!) }

describe('Observatory dropdown (D7)', () => {
  it('sits after D6 Celestial Body and before D8 Place, with Observatory Places at top and 7 Places (L7) below', () => {
    const { container } = render(<CosmosPath />)
    const order = [...container.querySelectorAll('[data-testid="cosmos-celestial"],[data-testid="observatory-btn"],[data-testid="people-btn"],[data-testid="nav-mode-btn"]')].map((e) => e.getAttribute('data-testid'))
    expect(order).toEqual(['cosmos-celestial', 'observatory-btn', 'people-btn', 'nav-mode-btn'])
    expect(screen.getByTestId('observatory-btn').textContent).toContain('Observatory')
    fireEvent.click(screen.getByTestId('observatory-btn'))
    expect(screen.getByTestId('observatory-places-top').textContent).toContain('Observatory Places')
    expect(screen.getAllByRole('menuitemradio').map((b) => b.textContent)).toEqual([
      '👥 Earthly Being✓',
      '◉ Voids Plans',
      '🛰️ WorldEScrapers',
      '🤖 XomniSystem',
      '💼 EarthlyBusiness',
      '⭐ Star System Business',
      '🗓️ 63 Years Plans'
    ])
  })
  it('WorldEScrapers on Earth shows D8 WorldEScrapers and D9 Domains-Lord', () => {
    render(<CosmosPath />)
    choose('system')
    expect(screen.getByTestId('system-btn').textContent).toContain('WorldEScrapers')
    expect(screen.queryByTestId('people-btn')).toBeNull()
    expect(screen.queryByTestId('nav-mode-btn')).toBeNull() // D9 waits for a pick in D8
    fireEvent.click(screen.getByTestId('system-btn'))
    expect(screen.getByTestId('system-user-domains-lord')).toBeTruthy()
    expect((screen.getByTestId('system-user-world-leaders') as HTMLButtonElement).disabled).toBe(false)
    expect(screen.queryByText(/Create Identity/)).toBeNull()
    fireEvent.click(screen.getByTestId('system-user-domains-lord'))
    expect(screen.getByTestId('nav-mode-btn').textContent).toContain('Domains-Lord')
  })
  it('choosing World Leaders in D8 updates D9 pill to World Leaders; Domains-Lord brings it back', async () => {
    render(<CosmosPath />); choose('system')
    fireEvent.click(screen.getByTestId('system-btn')); fireEvent.click(screen.getByTestId('system-user-world-leaders'))
    await waitFor(() => expect(useWorld.getState().user).toBe('world-leaders'))
    expect(screen.getByTestId('nav-mode-btn').textContent).toContain('World Leaders')
    fireEvent.click(screen.getByTestId('system-btn')); fireEvent.click(screen.getByTestId('system-user-domains-lord'))
    await waitFor(() => expect(useWorld.getState().user).toBe('domains-lord'))
    expect(screen.getByTestId('nav-mode-btn').textContent).toContain('Domains-Lord')
  })
  it('Voids Plans on Earth shows D8 Voids Plans and opens no modal dialog', () => {
    render(<CosmosPath />)
    choose('voidplans')
    expect(screen.getByTestId('people-btn').textContent).toContain('Voids Plans')
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('Earthly Being on Earth shows D8 and its Place card, then D9 only after an identity is picked; no window, no Profile Home', async () => {
    render(<CosmosPath />)
    choose('people')
    await waitFor(() => expect(useSpecialCardUi.getState()).toMatchObject({ activeKind: 'place', placeId: 'people' }))
    expect(screen.getByTestId('people-btn')).toBeTruthy()
    expect(screen.queryByTestId('nav-mode-btn')).toBeNull()
    fireEvent.click(screen.getByTestId('people-btn')); fireEvent.click(screen.getByTestId('people-person-p1'))
    expect(screen.getByTestId('nav-mode-btn')).toBeTruthy()
    expect(useSpecialCardUi.getState().activeKind).toBe('identity')
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('anywhere but Earth, Earthly Being says Coming soon and shows no D9 button', () => {
    render(<CosmosPath />)
    pickIn('cosmos-planet', /Mars/)
    fireEvent.click(screen.getByTestId('cosmos-celestial'))
    fireEvent.click(screen.getByTestId('cosmos-open-observatory'))
    expect(screen.queryByTestId('nav-mode-btn')).toBeNull()
    choose('people')
    expect(screen.getByText('Coming soon')).toBeTruthy()
  })
  it('XomniSystem, EarthlyBusiness, Star System Business and 63 Years Plans open their dedicated Place Cards', () => {
    render(<CosmosPath />)
    for (const id of ['xomni', 'business', 'starbusiness', 'plans63'] as const) {
      choose(id)
      expect(useSpecialCardUi.getState().activeKind).toBe('place')
      expect(useSpecialCardUi.getState().placeId).toBe(id)
    }
  })
})
