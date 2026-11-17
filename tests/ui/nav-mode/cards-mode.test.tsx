// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OmniboxBar } from '../../../src/renderer/src/components/browser/OmniboxBar'
import { BottomActions } from '../../../src/renderer/src/components/profile-sidebar/BottomActions'
import { useNavMode } from '../../../src/renderer/src/lib/nav-mode'
import { useCardsMode } from '../../../src/renderer/src/lib/cards-mode'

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

beforeEach(() => { localStorage.clear(); useNavMode.setState({ mode: 'company' }); useCardsMode.setState({ mode: 'individual' }) })
afterEach(cleanup)

const pick = (id: string): void => { fireEvent.click(screen.getByTestId('cards-mode-btn')); fireEvent.click(screen.getByTestId(id)) }

describe('Cards mode button', () => {
  it('sits between the working space button and the profile dropdown', () => {
    const { container } = render(<OmniboxBar {...props} />)
    const order = Array.from(container.querySelectorAll('[data-testid="company-btn"],[data-testid="cards-mode-btn"],[aria-label="Profile selector"]')).map((e) => e.getAttribute('data-testid') ?? e.getAttribute('aria-label'))
    expect(order).toEqual(['company-btn', 'cards-mode-btn', 'Profile selector'])
    expect(screen.getByTestId('cards-mode-btn').textContent).toContain('Individual Profile Cards')
    expect(screen.getByLabelText('Switch sidebar look')).toBeTruthy()
    expect(screen.getByLabelText('Hide sidebar')).toBeTruthy()
  })
  it('Profile Card Hub hides profile, card, tabs, collapse toggle and view dropdown; Individual restores them', () => {
    render(<OmniboxBar {...props} />)
    pick('cards-mode-hub')
    expect(screen.getByTestId('cards-mode-btn').textContent).toContain('Profile Card Hub')
    for (const l of ['Profile selector', 'Project card selector', 'Switch sidebar look', 'Hide sidebar']) expect(screen.queryByLabelText(l)).toBeNull()
    expect(screen.queryByText('Dashboard')).toBeNull()
    expect(screen.getByTestId('company-btn')).toBeTruthy()
    pick('cards-mode-individual')
    for (const l of ['Profile selector', 'Project card selector', 'Switch sidebar look', 'Hide sidebar']) expect(screen.getByLabelText(l)).toBeTruthy()
    expect(screen.getByText('Dashboard')).toBeTruthy()
  })
  it('Home mode shows no cards mode button, even when Hub is chosen', () => {
    useCardsMode.setState({ mode: 'hub' }); useNavMode.setState({ mode: 'home' })
    render(<OmniboxBar {...props} />)
    expect(screen.queryByTestId('cards-mode-btn')).toBeNull()
    expect(screen.getByLabelText('Open new tab')).toBeTruthy()
  })
  it('the left sidebar has no Hubs button', () => {
    render(<BottomActions c={{ sidebarButtons: {}, onOpenAccountsSettings: vi.fn() } as never} />)
    expect(screen.queryByLabelText('Collection hubs')).toBeNull()
    expect(screen.queryByText('Hubs')).toBeNull()
  })
})
