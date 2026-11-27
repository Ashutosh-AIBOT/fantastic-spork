// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OmniboxBar } from '../../../src/renderer/src/components/browser/OmniboxBar'
import { HomeMessage } from '../../../src/renderer/src/components/browser/nav-mode'
import { useCosmos, useObservatory } from '../../../src/renderer/src/lib/cosmos'
import { useNavMode } from '../../../src/renderer/src/lib/nav-mode'
import { usePeople } from '../../../src/renderer/src/lib/people'
import { HOME_PATH } from '../../../src/shared/cosmos'
import { useNavChain } from '../../../src/renderer/src/lib/nav-chain'

const company = { id: 'c1', name: 'Orbit Tech', createdAt: '', updatedAt: '' }
const profile = { id: 'p1', displayName: 'Priya', avatarColor: '#fff', createdAt: '', googleAuthStatus: 'not-signed-in', muted: false, apps: {} } as never
const props = {
  currentUrl: 'https://example.com', activeCompany: company, companies: [company], activeProfile: profile, profiles: [profile], activeProjectId: 'x', activeProjectName: 'Card X',
  allProjects: [], onNavigate: vi.fn(), onGoBack: vi.fn(), onGoForward: vi.fn(), onReload: vi.fn(), onSelectCompany: vi.fn(), onCreateCompany: vi.fn(), onSelectProfile: vi.fn(),
  onSelectProject: vi.fn(), onNewTab: vi.fn(), onToggleFullScreen: vi.fn(), onOpenObservability: vi.fn(), onOpenSettings: vi.fn(), onNewProject: vi.fn(),
  tabs: [{ id: 'tab_start', title: 'New Tab', url: '' }], activeTabId: 'tab_start', activeMode: 'browser' as const,
  cardTabs: [{ id: 'dashboard', title: 'Dashboard', icon: '▦', isActive: false, onClick: vi.fn() }],
}

beforeEach(() => {
  localStorage.clear()
  useNavMode.setState({ mode: 'company' })
  useCosmos.setState({ path: HOME_PATH, observatoryOpen: true }); useNavChain.setState({ depth: 4 })
  useObservatory.setState({ view: 'people' })
  usePeople.setState({ people: [{ id: 'u1', name: 'Asha', planetId: 'earth', createdAt: '' }], activeId: 'u1', loaded: true })
})
afterEach(cleanup)

describe('Home and Working Space modes', () => {
  it('Working Space shows the working space and profile buttons, the card tabs and no Settings tab', () => {
    render(<OmniboxBar {...props} />)
    expect(screen.getByTestId('company-btn')).toBeTruthy()
    expect(screen.getByLabelText('Profile selector')).toBeTruthy()
    expect(screen.getByText('Dashboard')).toBeTruthy()
    expect(screen.queryByText('Settings')).toBeNull() // settings live in the right rail only
  })
  it('switching to Home removes everything about working spaces; the browser stays', () => {
    render(<OmniboxBar {...props} />)
    act(() => useNavMode.setState({ mode: 'home' }))
    expect(useNavMode.getState().mode).toBe('home')
    for (const gone of [screen.queryByTestId('company-btn'), screen.queryByLabelText('Profile selector')]) expect(gone).toBeNull()
    expect(screen.queryByText('Dashboard')).toBeNull()
    expect(screen.queryByText('Settings')).toBeNull()
    expect(screen.queryByLabelText('Bookmarks bar')).toBeNull()
    expect(screen.getByLabelText('Open new tab')).toBeTruthy()
    expect(screen.getByText('Home', { selector: '.cosmic-tab-title' })).toBeTruthy()
    expect(screen.getByRole('textbox')).toBeTruthy()
  })
  it('in Home the + button opens a new tab', () => {
    useNavMode.setState({ mode: 'home' })
    const onNewTab = vi.fn()
    render(<OmniboxBar {...props} onNewTab={onNewTab} />)
    screen.getByLabelText('Open new tab').click()
    expect(onNewTab).toHaveBeenCalledTimes(1)
  })
  it('going back to Working Space brings the buttons back', () => {
    useNavMode.setState({ mode: 'home' })
    render(<OmniboxBar {...props} />)
    act(() => useNavMode.setState({ mode: 'company' }))
    expect(screen.getByTestId('company-btn')).toBeTruthy()
    expect(screen.getByLabelText('Profile selector')).toBeTruthy()
  })
  it('the Home screen is one plain message', () => {
    render(<HomeMessage />)
    expect(screen.getByTestId('home-message').textContent).toMatch(/Coming soon/i)
  })
})
