// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OmniboxBar } from '../../../src/renderer/src/components/browser/OmniboxBar'
import { HomeMessage } from '../../../src/renderer/src/components/browser/nav-mode'
import { useNavMode } from '../../../src/renderer/src/lib/nav-mode'

const company = { id: 'c1', name: 'Orbit Tech', createdAt: '', updatedAt: '' }
const profile = { id: 'p1', displayName: 'Priya', avatarColor: '#fff', createdAt: '', googleAuthStatus: 'not-signed-in', muted: false, apps: {} } as never
const props = {
  currentUrl: 'https://example.com', activeCompany: company, companies: [company], activeProfile: profile, profiles: [profile], activeProjectId: 'x', activeProjectName: 'Card X',
  allProjects: [], onNavigate: vi.fn(), onGoBack: vi.fn(), onGoForward: vi.fn(), onReload: vi.fn(), onSelectCompany: vi.fn(), onCreateCompany: vi.fn(), onSelectProfile: vi.fn(),
  onSelectProject: vi.fn(), onNewTab: vi.fn(), onToggleFullScreen: vi.fn(), onOpenObservability: vi.fn(), onOpenSettings: vi.fn(), onNewProject: vi.fn(),
  tabs: [{ id: 'tab_start', title: 'New Tab', url: '' }], activeTabId: 'tab_start', activeMode: 'browser' as const,
  cardTabs: [{ id: 'dashboard', title: 'Dashboard', icon: '▦', isActive: false, onClick: vi.fn() }],
  cardSettingsTab: { id: 's', title: 'Settings', icon: '⚙️', isActive: false, onClick: vi.fn() }
}

beforeEach(() => { localStorage.clear(); useNavMode.setState({ mode: 'company' }) })
afterEach(cleanup)

describe('Home and Company modes', () => {
  it('Company shows the company, profile and card buttons, the card tabs and the settings tab', () => {
    render(<OmniboxBar {...props} />)
    expect(screen.getByTestId('company-btn')).toBeTruthy()
    expect(screen.getByLabelText('Profile selector')).toBeTruthy()
    expect(screen.getByLabelText('Project card selector')).toBeTruthy()
    expect(screen.getByText('Dashboard')).toBeTruthy()
    expect(screen.getByText('Settings')).toBeTruthy()
  })
  it('switching to Home removes everything about companies; the browser stays', () => {
    render(<OmniboxBar {...props} />)
    fireEvent.click(screen.getByTestId('nav-mode-btn'))
    fireEvent.click(screen.getByTestId('nav-mode-home'))
    expect(useNavMode.getState().mode).toBe('home')
    expect(screen.getByTestId('nav-mode-btn').textContent).toContain('Home')
    for (const gone of [screen.queryByTestId('company-btn'), screen.queryByLabelText('Profile selector'), screen.queryByLabelText('Project card selector')]) expect(gone).toBeNull()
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
    fireEvent.click(screen.getByLabelText('Open new tab'))
    expect(onNewTab).toHaveBeenCalledTimes(1)
  })
  it('going back to Company brings the three buttons back', () => {
    useNavMode.setState({ mode: 'home' })
    render(<OmniboxBar {...props} />)
    fireEvent.click(screen.getByTestId('nav-mode-btn'))
    fireEvent.click(screen.getByTestId('nav-mode-company'))
    expect(screen.getByTestId('company-btn')).toBeTruthy()
    expect(screen.getByLabelText('Profile selector')).toBeTruthy()
  })
  it('the Home screen is one plain message', () => {
    render(<HomeMessage />)
    expect(screen.getByTestId('home-message').textContent).toMatch(/Home is coming soon/)
  })
})
