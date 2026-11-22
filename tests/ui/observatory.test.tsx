// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CosmosPath } from '../../src/renderer/src/components/browser/nav-mode'
import { useCosmos, useObservatory } from '../../src/renderer/src/lib/cosmos'
import { useWorld } from '../../src/renderer/src/lib/world'
import { HOME_PATH } from '../../src/shared/cosmos'

beforeEach(() => { localStorage.clear(); useCosmos.setState({ path: HOME_PATH }); useObservatory.setState({ view: 'people' }) })
afterEach(cleanup)
const choose = (id: string): void => { fireEvent.click(screen.getByTestId('observatory-btn')); fireEvent.click(screen.getByTestId(`observatory-${id}`)) }
const pickIn = (button: string, name: RegExp): void => { fireEvent.click(screen.getByTestId(button)); fireEvent.click(screen.getAllByRole('menuitemradio').find((b) => name.test(b.textContent ?? ''))!) }

describe('Observatory dropdown', () => {
  it('sits after Planet and before Home / Working Space, with an Information section (Planet Stats, Planet Growth) then Earthly Being, WorldEScrapers, XomniSystem, EarthlyBusiness, Voids Plans, Star System Business and 63 Years Plans (the last two coming soon), Earthly Being first chosen', () => {
    const { container } = render(<CosmosPath />)
    const order = [...container.querySelectorAll('[data-testid="cosmos-planet"],[data-testid="observatory-btn"],[data-testid="nav-mode-btn"]')].map((e) => e.getAttribute('data-testid'))
    expect(order).toEqual(['cosmos-planet', 'observatory-btn', 'nav-mode-btn'])
    expect(screen.getByTestId('observatory-btn').textContent).toContain('Earthly Being')
    fireEvent.click(screen.getByTestId('observatory-btn'))
    expect(screen.getAllByRole('menuitemradio').map((b) => b.textContent)).toEqual(['📊 Planet Stats', '📈 Planet Growth', '🤖 Planet Xomni', '👥 Earthly Being✓', '🛰️ WorldEScrapers', '🤖 XomniSystem', '💼 EarthlyBusiness', '◉ Voids Plans', '⭐ Star System Business', '🗓️ 63 Years Plans'])
  })
  it('System on Earth shows the System button (Domains-Lord) instead of People, with Home / Working Space after it and no Create account', () => {
    render(<CosmosPath />)
    choose('system')
    expect(screen.getByTestId('system-btn').textContent).toContain('Domains-Lord')
    expect(screen.queryByTestId('people-btn')).toBeNull(); expect(screen.getByTestId('nav-mode-btn')).toBeTruthy()
    fireEvent.click(screen.getByTestId('system-btn'))
    expect(screen.getByTestId('system-user-domains-lord')).toBeTruthy(); expect((screen.getByTestId('system-user-world-leaders') as HTMLButtonElement).disabled).toBe(false)
    expect(screen.queryByText(/Create account/)).toBeNull()
  })
  it('choosing World Leaders in the System button shows its name and tells the world which user is chosen; Domains-Lord brings the other back', async () => {
    render(<CosmosPath />); choose('system')
    fireEvent.click(screen.getByTestId('system-btn')); fireEvent.click(screen.getByTestId('system-user-world-leaders'))
    await waitFor(() => expect(useWorld.getState().user).toBe('world-leaders')); expect(screen.getByTestId('system-btn').textContent).toContain('World Leaders')
    fireEvent.click(screen.getByTestId('system-btn')); fireEvent.click(screen.getByTestId('system-user-domains-lord'))
    await waitFor(() => expect(useWorld.getState().user).toBe('domains-lord')); expect(screen.getByTestId('system-btn').textContent).toContain('Domains-Lord')
  })
  it('Voids Plans on Earth shows Home / Working Space like Earthly Being, opens no window, and shows its own name', () => {
    render(<CosmosPath />)
    choose('voidplans')
    expect(screen.getByTestId('observatory-btn').textContent).toContain('Voids Plans')
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('Earthly Being on Earth shows Home / Working Space and opens no window', () => {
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
  it('anywhere but Earth, Earthly Being says Coming soon and shows no working spaces', () => {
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
  it('the dropdown has the Information section first (Planet Stats, Planet Growth) and XomniSystem and EarthlyBusiness open a Coming soon page', () => {
    render(<CosmosPath />)
    fireEvent.click(screen.getByTestId('observatory-btn'))
    expect(screen.getByTestId('observatory-information').textContent).toMatch(/Information.*Planet Stats.*Planet Growth/)
    fireEvent.click(screen.getByTestId('observatory-xomni'))
    expect(screen.getByRole('dialog', { name: /XomniSystem of Earth/ })).toBeTruthy(); expect(screen.getByText('Coming soon')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    choose('business'); expect(screen.getByRole('dialog', { name: /EarthlyBusiness of Earth/ })).toBeTruthy()
  })
  it('Star System Business and 63 Years Plans are the last two places and open a Coming soon page without leaving the people places', async () => {
    render(<CosmosPath />)
    for (const [id, name] of [['starbusiness', 'Star System Business'], ['plans63', '63 Years Plans']] as const) {
      choose(id); await waitFor(() => expect(screen.getByTestId(`observatory-page-${id}`)).toBeTruthy()); expect(screen.getByTestId('observatory-btn').textContent).toContain(name)
      expect(screen.getByTestId(`observatory-page-${id}`).textContent).toMatch(/coming soon/i); cleanup(); render(<CosmosPath />)
    }
  })
})
