// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OmniboxBar } from '../../../src/renderer/src/components/browser/OmniboxBar'
import { CardsModeButton } from '../../../src/renderer/src/components/browser/nav-mode/CardsModeButton'
import { useCosmos, useObservatory } from '../../../src/renderer/src/lib/cosmos'
import { useNavMode } from '../../../src/renderer/src/lib/nav-mode'
import { useCardsMode } from '../../../src/renderer/src/lib/cards-mode'
import { usePeople } from '../../../src/renderer/src/lib/people'
import { HOME_PATH } from '../../../src/shared/cosmos'
import { useNavChain } from '../../../src/renderer/src/lib/nav-chain'

const company = { id: 'c1', name: 'Orbit Tech', createdAt: '', updatedAt: '' }
const profile = { id: 'p1', displayName: 'Priya', avatarColor: '#fff', createdAt: '', googleAuthStatus: 'not-signed-in', muted: false, apps: {} } as never
const props = {
  currentUrl: 'https://example.com', activeCompany: company, companies: [company], activeProfile: profile, profiles: [profile], activeProjectId: 'x', activeProjectName: 'Card X',
  allProjects: [], onNavigate: vi.fn(), onGoBack: vi.fn(), onGoForward: vi.fn(), onReload: vi.fn(), onSelectCompany: vi.fn(), onCreateCompany: vi.fn(), onSelectProfile: vi.fn(),
  onSelectProject: vi.fn(), onNewTab: vi.fn(), onToggleFullScreen: vi.fn(), onOpenObservability: vi.fn(), onOpenSettings: vi.fn(), onNewProject: vi.fn(),
  onToggleSidebar: vi.fn(), showLookSwitcher: true, onSelectLook: vi.fn(), sidebarLook: 'basic' as const,
  tabs: [{ id: 'tab_start', title: 'New Tab', url: '' }], activeTabId: 'tab_start', activeMode: 'browser' as const,
  cardTabs: [{ id: 'dashboard', title: 'Dashboard', icon: '▦', isActive: false, onClick: vi.fn() }],
}

beforeEach(() => {
  localStorage.clear()
  useNavMode.setState({ mode: 'company' })
  useCardsMode.setState({ mode: 'individual' })
  useCosmos.setState({ path: HOME_PATH, observatoryOpen: true }); useNavChain.setState({ depth: 4 })
  useObservatory.setState({ view: 'people' })
  usePeople.setState({ people: [{ id: 'u1', name: 'Asha', planetId: 'earth', createdAt: '' }], activeId: 'u1', loaded: true })
})
afterEach(cleanup)

const pick = (id: string): void => { fireEvent.click(screen.getByTestId('cards-mode-btn')); fireEvent.click(screen.getByTestId(id)) }

describe('Cards mode button', () => {
  it('renders CardsModeButton with Individual Profile Cards label and OmniboxBar controls', () => {
    render(<><CardsModeButton /><OmniboxBar {...props} /></>)
    expect(screen.getByTestId('cards-mode-btn').textContent).toContain('Individual Profile Cards')
    expect(screen.getByTestId('company-btn')).toBeTruthy()
    expect(screen.getByLabelText('Profile selector')).toBeTruthy()
    expect(screen.getByLabelText('Switch sidebar look')).toBeTruthy()
    expect(screen.getByLabelText('Hide sidebar')).toBeTruthy()
  })
  it('Profile Card Hub hides bookmarks bar controls (view dropdown and Hide sidebar); Individual restores them', () => {
    render(<><CardsModeButton /><OmniboxBar {...props} /></>)
    pick('cards-mode-hub')
    expect(screen.getByTestId('cards-mode-btn').textContent).toContain('Profile Card Hub')
    for (const l of ['Switch sidebar look', 'Hide sidebar']) expect(screen.queryByLabelText(l)).toBeNull()
    expect(screen.getByTestId('company-btn')).toBeTruthy()
    pick('cards-mode-individual')
    for (const l of ['Switch sidebar look', 'Hide sidebar']) expect(screen.getByLabelText(l)).toBeTruthy()
    expect(screen.getByText('Dashboard')).toBeTruthy()
  })
  it('Home mode shows no working space controls even when Hub is chosen', () => {
    useCardsMode.setState({ mode: 'hub' }); useNavMode.setState({ mode: 'home' })
    render(<OmniboxBar {...props} />)
    expect(screen.queryByTestId('cards-mode-btn')).toBeNull()
    expect(screen.queryByTestId('company-btn')).toBeNull()
    expect(screen.getByLabelText('Open new tab')).toBeTruthy()
  })
})
