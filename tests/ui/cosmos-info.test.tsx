// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OmniboxBar } from '../../src/renderer/src/components/browser/OmniboxBar'
import { CosmosPath } from '../../src/renderer/src/components/browser/nav-mode'
import { InfoSection } from '../../src/renderer/src/components/browser/nav-mode/InfoSection'
import { CosmosInfoHost } from '../../src/renderer/src/components/cosmos-info'
import { useCosmos } from '../../src/renderer/src/lib/cosmos'
import { useCosmosInfo } from '../../src/renderer/src/lib/cosmos-info'
import { usePeople } from '../../src/renderer/src/lib/people'
import { HOME_PATH } from '../../src/shared/cosmos'
import { useNavChain } from '../../src/renderer/src/lib/nav-chain'
import { useSpecialCardUi } from '../../src/renderer/src/lib/special-card-ui'

const company = { id: 'c1', name: 'Acme', createdAt: '', updatedAt: '' }
const indiv = { id: 'p1', displayName: 'Priya', customName: 'Priya', avatarColor: '#fff', createdAt: '', googleAuthStatus: 'not-signed-in', muted: false, accountScope: 'individual', apps: {} } as never
const css = readFileSync(join(process.cwd(), 'src/renderer/src/styles/21-cosmos-info.css'), 'utf8')
const isInfo = (b: HTMLElement): boolean => (b.getAttribute('data-testid') ?? '').startsWith('cosmos-info')
const choices = () => screen.getAllByRole('menuitemradio').filter((b) => !isInfo(b))
const pick = (name: RegExp) => choices().find((b) => name.test(b.textContent ?? ''))!

/** The five information levels: the dropdown, what its Information section is about, its two buttons and the page they open. */
const LEVELS = [
  { dropdown: 'cosmos-galaxy', scope: 'universe', level: 1, about: 'Cosmos · Universe · About', health: 'Universe Health', title: /Cosmos · The Universe/, healthTitle: /Universe Health/, count: 5, text: /Big Bang/ },
  { dropdown: 'cosmos-spiral-arm', scope: 'milky-way', level: 2, about: 'Milky Way · About', health: 'Milky Way Health', title: /Milky Way · Our Galaxy/, healthTitle: /Milky Way Health/, count: 6, text: /Sagittarius A\*/ },
  { dropdown: 'cosmos-star-system', scope: 'orion-spur', level: 3, about: 'Orion Spur · About', health: 'Orion Spur Health', title: /Orion Spur · Our Neighbourhood/, healthTitle: /Orion Spur Health/, count: 5, text: /Local Bubble/ },
  { dropdown: 'cosmos-planet', scope: 'solar-system', level: 4, about: 'Solar System · About', health: 'Solar System Health', title: /Solar System · Our Home System/, healthTitle: /Solar System Health/, count: 10, text: /asteroid belt/ },
  { dropdown: 'people-btn', scope: 'earth', level: 6, about: 'Earth · About', health: 'Earth Health', title: /Earth · Our Planet/, healthTitle: /Earth Health/, count: 0, text: /magnetic field/ }
] as const

beforeEach(() => {
  localStorage.clear(); useCosmos.setState({ path: HOME_PATH, observatoryOpen: true }); useNavChain.setState({ depth: 4, observatoryCard: false }); useSpecialCardUi.getState().closeSpecialCard(); useCosmosInfo.setState({ scope: 'universe', page: null, level: 1 })
  usePeople.setState({ people: [{ id: 'u1', name: 'Asha', planetId: 'earth', createdAt: '' }], activeId: 'u1', loaded: true })
})
afterEach(cleanup)

describe('Information at every step of the path', () => {
  for (const L of LEVELS) {
    it(`${L.dropdown}: InfoSection renders About and Health of ${L.scope} and dropdown lists ${L.count || 'planet'} items`, () => {
      render(<><CosmosPath /><InfoSection scope={L.scope} level={L.level} close={vi.fn()} /></>)
      const section = screen.getByTestId(`cosmos-info-section-${L.scope}`)
      expect(section.textContent).toContain('Information')
      expect(screen.getByTestId(`cosmos-info-${L.scope}-about`).textContent).toContain(L.about)
      expect(screen.getByTestId(`cosmos-info-${L.scope}-health`).textContent).toContain(L.health)
      if (L.count) {
        fireEvent.click(screen.getByTestId(L.dropdown))
        expect(choices()).toHaveLength(L.count)
      }
    })
    it(`${L.dropdown}: About and Health open full-screen pages, the open item is ticked, and Esc closes`, () => {
      render(<><InfoSection scope={L.scope} level={L.level} close={vi.fn()} /><CosmosInfoHost /></>)
      fireEvent.click(screen.getByTestId(`cosmos-info-${L.scope}-about`))
      expect(screen.getByRole('dialog', { name: L.title })).toBeTruthy()
      expect(within(screen.getByTestId('info-about')).getAllByText(L.text).length).toBeGreaterThan(0)
      expect(within(screen.getByTestId('info-page')).queryByRole('button', { name: /close|about|health/i })).toBeNull()
      expect(screen.getByTestId(`cosmos-info-${L.scope}-about`).getAttribute('aria-checked')).toBe('true')
      expect(screen.getAllByRole('menuitemradio').filter((b) => isInfo(b) && b.getAttribute('aria-checked') === 'true')).toHaveLength(1)
      fireEvent.click(screen.getByTestId(`cosmos-info-${L.scope}-health`))
      expect(screen.getByRole('dialog', { name: L.healthTitle })).toBeTruthy()
      expect(screen.getByTestId('info-status')).toBeTruthy()
      fireEvent.keyDown(window, { key: 'Escape' })
      expect(screen.queryByTestId('info-page')).toBeNull()
    })
  }
  it('picking an item in a dropdown closes the page and shows the item', () => {
    render(<><CosmosPath /><CosmosInfoHost /></>)
    for (const [dropdown, name] of [['cosmos-galaxy', /Milky Way/], ['cosmos-spiral-arm', /Orion Spur/], ['cosmos-star-system', /Solar System/], ['cosmos-planet', /Mars/]] as const) {
      act(() => useCosmosInfo.getState().open('universe', 'about', 1))
      fireEvent.click(screen.getByTestId(dropdown)); fireEvent.click(pick(name))
      expect(screen.queryByTestId('info-page')).toBeNull()
    }
    expect(screen.getByTestId('cosmos-celestial').textContent).toContain('Mars')
  })
  it('picking a person closes the Earth page', () => {
    render(<><CosmosPath /><CosmosInfoHost /></>)
    act(() => useCosmosInfo.getState().open('earth', 'health', 6))
    fireEvent.click(screen.getByTestId('people-btn')); fireEvent.click(pick(/Asha/))
    expect(screen.queryByTestId('info-page')).toBeNull()
  })
})

describe('The pages and the top bar', () => {
  it('have a section list, key numbers, a composition bar (universe), a status and ending tags', () => {
    render(<CosmosInfoHost />)
    act(() => useCosmosInfo.getState().open('universe', 'about', 1))
    expect(screen.getByTestId('info-toc').querySelectorAll('button')).toHaveLength(5)
    expect(screen.getByLabelText('Key numbers').textContent).toContain('13.8 billion')
    expect(screen.getByTestId('info-summary').querySelectorAll('li')).toHaveLength(3)
    expect(screen.getByTestId('info-sources').textContent).toMatch(/^Sources: .*Planck/)
    expect(screen.getByTestId('info-composition').getAttribute('aria-label')).toBe('Ordinary matter 5%, Dark matter 27%, Dark energy 68%')
    act(() => useCosmosInfo.getState().open('universe', 'health', 1))
    expect(screen.getByTestId('info-toc').querySelectorAll('button')).toHaveLength(4)
    expect(screen.getByText('Most likely')).toBeTruthy()
    act(() => useCosmosInfo.getState().open('earth', 'health', 6))
    expect(screen.getByTestId('info-plain').textContent).toMatch(/Under strain/)
    expect(screen.getByTestId('info-status').textContent).toContain('Under strain')
    expect(screen.getByTestId('info-closing').textContent).toMatch(/500 years/)
  })
  it('keep the dropdowns up to the one that opened a page, hide the ones after it and the card tabs, and bring them back after', () => {
    const { container } = render(<><OmniboxBar currentUrl="cosmic://newtab" activeCompany={company as never} companies={[company] as never} activeProfile={indiv} profiles={[indiv]} activeProjectId="" activeProjectName="" allProjects={[]}
      onNavigate={vi.fn()} onGoBack={vi.fn()} onGoForward={vi.fn()} onReload={vi.fn()} onSelectCompany={vi.fn()} onCreateCompany={vi.fn()} onSelectProfile={vi.fn()} onSelectProject={vi.fn()} onToggleFullScreen={vi.fn()} onOpenObservability={vi.fn()} /><CosmosInfoHost /></>)
    const group = container.querySelector('.cosmic-navbar-selectors-group') as HTMLElement
    const tabs = container.querySelector('.cosmic-tabs-scroll-area') as HTMLElement
    expect(group.className).not.toContain('is-info')
    for (const level of [1, 2, 3, 4, 6]) {
      act(() => useCosmosInfo.getState().open('universe', 'about', level))
      expect(group.classList.contains(`is-info-${level}`)).toBe(true)
      expect(tabs.style.display).toBe('none')
      expect(css).toContain(`is-info-${Math.min(level, 5)}`)
    }
    expect(css).toMatch(/\.cosmic-navbar-selectors-group\[class\*="is-info"\] \.cosmic-navbar-selector-container:not\(\[data-info-level\]\)\s*\{\s*display:\s*none/)
    for (const [name, lvl] of [['cosmos-galaxy', 1], ['cosmos-spiral-arm', 2], ['cosmos-star-system', 3], ['cosmos-planet', 4]] as const) expect(container.querySelector(`[data-testid="${name}"]`)!.closest('[data-info-level]')!.getAttribute('data-info-level')).toBe(String(lvl))
    expect(container.querySelector('[data-testid="observatory-btn"]')!.closest('[data-info-level]')!.getAttribute('data-info-level')).toBe('6')
    expect(container.querySelector('[data-testid="people-btn"]')!.closest('[data-info-level]')!.getAttribute('data-info-level')).toBe('7')
    act(() => useCosmosInfo.getState().close())
    expect(group.className).not.toContain('is-info')
    expect(tabs.style.display).not.toBe('none')
  })
})
