// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OmniboxBar } from '../../src/renderer/src/components/browser/OmniboxBar'
import { useWelcomeUi } from '../../src/renderer/src/components/welcome'
import { usePeople } from '../../src/renderer/src/lib/people'
import { useCosmos } from '../../src/renderer/src/lib/cosmos'
import { HOME_PATH } from '../../src/shared/cosmos'
import { useNavChain } from '../../src/renderer/src/lib/nav-chain'

const company = { id: 'c1', name: 'Acme Studio', createdAt: '', updatedAt: '' }
const indiv = { id: 'p1', displayName: 'Priya', customName: 'Priya', avatarColor: '#fff', createdAt: '', googleAuthStatus: 'not-signed-in', muted: false, accountScope: 'individual', apps: {} } as never
const observer = { id: 'o1', displayName: 'Observer', avatarColor: '#fff', createdAt: '', googleAuthStatus: 'not-signed-in', muted: false, accountScope: 'observer', apps: {} } as never
const person = { id: 'u1', name: 'Asha', planetId: 'earth', createdAt: '' }

const bar = (companies: unknown[], profiles: unknown[]) => (
  <OmniboxBar currentUrl="cosmic://newtab" activeCompany={(companies[0] as never) ?? null} companies={companies as never} activeProfile={(profiles[0] as never) ?? null} profiles={profiles as never}
    activeProjectId="" activeProjectName="" allProjects={[]} onNavigate={vi.fn()} onGoBack={vi.fn()} onGoForward={vi.fn()} onReload={vi.fn()} onSelectCompany={vi.fn()} onCreateCompany={vi.fn()}
    onSelectProfile={vi.fn()} onSelectProject={vi.fn()} onToggleFullScreen={vi.fn()} onOpenObservability={vi.fn()} onNewTab={vi.fn()} tabs={[{ id: 't1', title: 'New Tab', url: '' }]} activeTabId="t1" />
)
const ids = (container: HTMLElement): string[] => [...container.querySelectorAll('[data-testid]')].map((e) => e.getAttribute('data-testid') ?? '')
const tabsHidden = (container: HTMLElement): boolean => (container.querySelector('.cosmic-tabs-scroll-area') as HTMLElement).style.display === 'none'

beforeEach(() => {
  localStorage.clear()
  useCosmos.setState({ path: HOME_PATH })
  usePeople.setState({ people: [], activeId: null, loaded: true })
  useWelcomeUi.setState({ placeConfirmed: false, profileDone: false, tail: null, place: {} })
})
afterEach(cleanup)

describe('The top bar during the first-time setup', () => {
  it('starts with no dropdown at all and no tabs or + button', () => {
    const { container } = render(bar([], []))
    for (const id of ['cosmos-galaxy', 'cosmos-spiral-arm', 'cosmos-star-system', 'cosmos-planet', 'observatory-btn', 'people-btn', 'nav-mode-btn', 'company-btn', 'cards-mode-btn']) expect(ids(container), id).not.toContain(id)
    expect(screen.queryByRole('button', { name: /profile selector/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /project card selector/i })).toBeNull()
    expect(tabsHidden(container)).toBe(true)
  })
  it('shows each place only after it is chosen, read-only, one by one', () => {
    useWelcomeUi.setState({ place: { galaxy: 'milky-way' } })
    const { container, rerender } = render(bar([], []))
    expect(ids(container)).toContain('cosmos-galaxy')
    expect(ids(container)).not.toContain('cosmos-spiral-arm')
    fireEvent.click(screen.getByTestId('cosmos-galaxy'))
    expect(screen.queryByRole('menu')).toBeNull()
    useWelcomeUi.setState({ place: { galaxy: 'milky-way', arm: 'orion-spur', system: 'solar-system', planet: 'earth' } })
    rerender(bar([], []))
    for (const id of ['cosmos-galaxy', 'cosmos-spiral-arm', 'cosmos-star-system', 'cosmos-planet']) expect(ids(container)).toContain(id)
    expect(ids(container)).not.toContain('observatory-btn')
    expect(ids(container)).not.toContain('people-btn')
  })
  it('shows People once the identity exists, the working space once it is created, and the profile once it exists; never the rest', () => {
    useWelcomeUi.setState({ placeConfirmed: true, place: { galaxy: 'milky-way', arm: 'orion-spur', system: 'solar-system', planet: 'earth' } })
    usePeople.setState({ people: [person], activeId: 'u1', loaded: true })
    const { container, rerender } = render(bar([], []))
    expect(ids(container)).toContain('people-btn')
    expect(ids(container)).not.toContain('company-btn')
    rerender(bar([company], [observer]))
    expect(ids(container)).toContain('company-btn')
    expect(screen.queryByRole('button', { name: /profile selector/i })).toBeNull()
    useWelcomeUi.setState({ profileDone: true, tail: 'ai' })
    rerender(bar([company], [observer, indiv]))
    expect(screen.getByRole('button', { name: /profile selector/i })).toBeTruthy()
    for (const id of ['nav-mode-btn', 'observatory-btn', 'cards-mode-btn']) expect(ids(container), id).not.toContain(id)
    expect(screen.queryByRole('button', { name: /project card selector/i })).toBeNull()
    expect(tabsHidden(container)).toBe(true)
  })
  it('when the setup is over everything shows as before', () => {
    useCosmos.setState({ path: HOME_PATH, observatoryOpen: true }); useNavChain.setState({ depth: 4 })
    useWelcomeUi.setState({ placeConfirmed: true, profileDone: true, tail: null })
    usePeople.setState({ people: [person], activeId: 'u1', loaded: true })
    const { container } = render(bar([company], [observer, indiv]))
    for (const id of ['cosmos-galaxy', 'cosmos-celestial', 'observatory-btn', 'people-btn', 'nav-mode-btn', 'company-btn', 'profile-selector-btn']) expect(ids(container), id).toContain(id)
    expect(tabsHidden(container)).toBe(false)
  })
})
