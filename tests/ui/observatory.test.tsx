// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CosmosPath } from '../../src/renderer/src/components/browser/nav-mode'
import { useCosmos, useObservatory } from '../../src/renderer/src/lib/cosmos'
import { useSystemUi } from '../../src/renderer/src/lib/system-ui'
import { HOME_PATH } from '../../src/shared/cosmos'

beforeEach(() => { localStorage.clear(); useCosmos.setState({ path: HOME_PATH }); useObservatory.setState({ view: 'people' }) })
afterEach(cleanup)
const choose = (id: string): void => { fireEvent.click(screen.getByTestId('observatory-btn')); fireEvent.click(screen.getByTestId(`observatory-${id}`)) }
const pickIn = (button: string, name: RegExp): void => { fireEvent.click(screen.getByTestId(button)); fireEvent.click(screen.getAllByRole('menuitemradio').find((b) => name.test(b.textContent ?? ''))!) }

describe('Observatory dropdown', () => {
  it('sits after Planet and before Home / Working Space, with the pages Planet Stats, Planet People, System and Planet Growth, Planet People first chosen', () => {
    const { container } = render(<CosmosPath />)
    const order = [...container.querySelectorAll('[data-testid="cosmos-planet"],[data-testid="observatory-btn"],[data-testid="nav-mode-btn"]')].map((e) => e.getAttribute('data-testid'))
    expect(order).toEqual(['cosmos-planet', 'observatory-btn', 'nav-mode-btn'])
    expect(screen.getByTestId('observatory-btn').textContent).toContain('Planet People')
    fireEvent.click(screen.getByTestId('observatory-btn'))
    expect(screen.getAllByRole('menuitemradio').map((b) => b.textContent)).toEqual(['📊 Planet Stats', '👥 Planet People✓', '🛰️ System', '📈 Planet Growth'])
  })
  it('System on Earth shows the System button with its list already open (Domains-Lord, World Leaders) instead of People, with no Create account; choosing Domains-Lord adds Home / Working Space, Working Space, Profile and Card, the same count as People', async () => {
    ;(window as any).api = { collections: { systemTree: async () => ({ ok: true, value: { workspaces: [{ id: 'ws-01', name: 'Universe', group: 1, cards: [] }] } }) } }
    render(<CosmosPath />)
    choose('system')
    expect(useSystemUi.getState().open).toBe(false)
    expect(screen.getByTestId('system-btn').textContent).toContain('Domains-Lord')
    expect(screen.getByTestId('system-user-domains-lord')).toBeTruthy()
    expect(screen.queryByTestId('people-btn')).toBeNull(); expect(screen.queryByTestId('nav-mode-btn')).toBeNull()
    fireEvent.click(screen.getByTestId('system-user-domains-lord'))
    expect(useSystemUi.getState().active).toBe(true)
    expect(await screen.findByTestId('system-ws')).toBeTruthy(); expect(screen.getByTestId('nav-mode-btn')).toBeTruthy(); expect(screen.getByTestId('system-profile')).toBeTruthy(); expect(screen.getByTestId('system-card')).toBeTruthy()
    useSystemUi.setState({ active: false })
  })
  it('Planet People on Earth shows Home / Working Space and opens no window', () => {
    render(<CosmosPath />)
    choose('people')
    expect(screen.getByTestId('nav-mode-btn')).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('Planet Stats hides Home / Working Space and tells about the planet; People brings them back', () => {
    render(<CosmosPath />)
    choose('stats')
    expect(screen.queryByTestId('nav-mode-btn')).toBeNull()
    expect(screen.getByRole('dialog', { name: /Planet Stats of Earth/ })).toBeTruthy()
    expect(screen.getByText('12,756 km')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    choose('people')
    expect(screen.getByTestId('nav-mode-btn')).toBeTruthy()
  })
  it('Planet Growth says Coming soon', () => {
    render(<CosmosPath />)
    choose('growth')
    expect(screen.getByRole('dialog', { name: /Planet Growth of Earth/ })).toBeTruthy()
    expect(screen.getByText('Coming soon')).toBeTruthy()
  })
  it('anywhere but Earth, Planet People says Coming soon and shows no working spaces', () => {
    render(<CosmosPath />)
    pickIn('cosmos-planet', /Mars/)
    expect(screen.queryByTestId('nav-mode-btn')).toBeNull()
    choose('people')
    expect(screen.getByText('Coming soon')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    choose('stats')
    expect(screen.getByText('6,792 km')).toBeTruthy()
  })
  it('a planet with no numbers yet says Coming soon on Planet Stats', () => {
    render(<CosmosPath />)
    pickIn('cosmos-star-system', /Alpha Centauri/)
    choose('stats')
    expect(screen.getByText('Coming soon')).toBeTruthy()
  })
})
