// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppTopbar } from '../../src/renderer/src/app/AppTopbar'
import type { AppCtx } from '../../src/renderer/src/app/use-app'
import { SystemPick } from '../../src/renderer/src/components/SystemPick'
import { WorldSwitchBar } from '../../src/renderer/src/layout/WorldSwitchBar'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'
import { useProfileStore } from '../../src/renderer/src/hooks/useProfiles'
import { useCosmos, useObservatory } from '../../src/renderer/src/lib/cosmos'
import { useNavChain } from '../../src/renderer/src/lib/nav-chain'
import { useNavMode } from '../../src/renderer/src/lib/nav-mode'
import { usePeople } from '../../src/renderer/src/lib/people'
import { useSpecialCardUi } from '../../src/renderer/src/lib/special-card-ui'
import { useWorld } from '../../src/renderer/src/lib/world'
import { HOME_PATH } from '../../src/shared/cosmos'
import { DEFAULT_APP_SETTINGS } from '../../src/shared/ipc-contract'

const company = { id: 'c1', name: 'Orbit Tech', createdAt: '', updatedAt: '' }
const profiles = [
  {
    id: 'p1',
    companyId: 'c1',
    displayName: 'Ashutosh',
    customName: 'Ashutosh',
    avatarColor: '#fff',
    createdAt: '',
    googleAuthStatus: 'not-signed-in',
    muted: false,
    accountScope: 'individual',
    apps: {}
  }
]
const projects = [
  {
    id: 'proj-1',
    name: 'Freelancing Project',
    clientName: 'Client A',
    profileId: 'p1',
    teamId: 't1',
    appId: 'slack',
    tokenSource: 'oauth',
    monitors: [],
    cardType: 'freelance',
    createdAt: ''
  }
]

function makeAppCtx(overrides: Partial<AppCtx> = {}): AppCtx {
  return {
    profiles,
    activeProfileId: 'p1',
    activeAppId: null,
    setUnifiedSettingsOpen: vi.fn(),
    setNewProfileModalOpen: vi.fn(),
    setAccountsModalOpen: vi.fn(),
    activeCustomLinkId: null,
    settings: { ...DEFAULT_APP_SETTINGS, sidebarCollapsed: false },
    setSettings: vi.fn(),
    splitSecondary: null,
    companies: [company],
    activeCompany: company,
    setActiveCompany: vi.fn(),
    setShowCompanyObservability: vi.fn(),
    setActiveHub: vi.fn(),
    setToast: vi.fn(),
    activeProfile: profiles[0],
    basicActiveTab: 'dashboard',
    splitMode: 'normal',
    rightControlSidebarOpen: false,
    setRightControlSidebarOpen: vi.fn(),
    activeCardProject: projects[0],
    resolvedActiveCardProject: projects[0],
    setSidebarCollapsed: vi.fn(),
    handleSelectProfile: vi.fn(async () => undefined),
    topbarMode: 'card',
    setIsNewTab: vi.fn(),
    tabs: [{ id: 'tab_1', title: 'New Tab', url: '' }],
    activeTabId: 'tab_1',
    activeViewUrl: 'cosmic://dashboard',
    handleSelectTab: vi.fn(),
    handleCloseTab: vi.fn(),
    handleNewTab: vi.fn(),
    handleOmniboxNavigate: vi.fn(),
    handleSelectProjectFromNavbar: vi.fn(),
    handleCreateCompany: vi.fn(async () => undefined),
    allProjectsList: projects,
    companyProfiles: profiles,
    handleRenameProject: vi.fn(async () => undefined),
    pinnedProjects: [],
    handleSelectPinnedProject: vi.fn(),
    projectCardTabs: [
      { id: 'dashboard', title: 'Dashboard', icon: '📊', isActive: true, onClick: vi.fn() }
    ],
    showEmbed: false,
    splitOn: false,
    ...overrides
  } as unknown as AppCtx
}

beforeEach(() => {
  localStorage.clear()
  useCosmos.setState({ path: HOME_PATH, observatoryOpen: true })
  useNavChain.setState({ depth: 4, observatoryCard: false })
  useSpecialCardUi.getState().closeSpecialCard()
  useObservatory.setState({ view: 'people' })
  usePeople.setState({ people: [{ id: 'u1', name: 'Ashutosh', planetId: 'earth', createdAt: '' }], activeId: 'u1', loaded: true })
  useProfileStore.setState({ profiles: profiles as never, activeProfileId: 'p1' })
  useNavMode.setState({ mode: 'company' })
  useWorld.setState({ switching: false })
})

afterEach(cleanup)

describe('T-03 characterization: AppTopbar, WorldSwitchBar, SystemPick, Avatar & Colon menus', () => {
  it('AppTopbar exposes navigation, window, bookmarks, avatar and browser menus with working handlers and only-one-open', () => {
    const ctx = makeAppCtx()
    render(<AppTopbar c={ctx} />)

    expect(screen.getByRole('banner', { name: 'Browser navigation and tabs' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Back' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Forward' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Reload' })).toBeTruthy()
    expect(screen.getByRole('textbox', { name: 'Address and search bar' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Minimize window' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Maximize window' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Close window' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Observability' }))
    expect(ctx.setShowCompanyObservability).toHaveBeenCalledWith(true)

    fireEvent.click(screen.getByRole('button', { name: 'Hide sidebar' }))
    expect(ctx.setSidebarCollapsed).toHaveBeenCalledWith(true)

    fireEvent.click(screen.getByRole('button', { name: 'Open new tab' }))
    expect(ctx.handleNewTab).toHaveBeenCalledTimes(1)

    // Opening avatar menu, then browser colon menu keeps only one open via mousedown outside-click
    const avatarBtn = screen.getByRole('button', { name: 'Profile and account menu' })
    const colonBtn = screen.getByRole('button', { name: 'Browser menu' })
    expect(colonBtn.getAttribute('aria-expanded')).toBe('false')

    fireEvent.click(avatarBtn)
    expect(screen.getAllByRole('menu')).toHaveLength(1)
    expect(screen.getByTestId('menu-company-current').textContent).toContain('Orbit Tech')

    fireEvent.mouseDown(colonBtn)
    fireEvent.click(colonBtn)
    expect(colonBtn.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getAllByRole('menu')).toHaveLength(1)

    // Zoom controls inside colon menu work and Escape closes it
    expect(screen.getByText('100%')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(screen.getByText('110%')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }))
    expect(screen.getByText('100%')).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
    expect(colonBtn.getAttribute('aria-expanded')).toBe('false')

    // Opening company dropdown then profile dropdown keeps only one open
    const companyBtn = screen.getByTestId('company-btn')
    const profileBtn = screen.getByTestId('profile-selector-btn')
    fireEvent.click(companyBtn)
    expect(companyBtn.getAttribute('aria-expanded')).toBe('true')
    expect(within(screen.getByRole('menu')).getByTestId('company-workspace-card-open')).toBeTruthy()

    fireEvent.mouseDown(profileBtn)
    fireEvent.click(profileBtn)
    expect(companyBtn.getAttribute('aria-expanded')).toBe('false')
    expect(profileBtn.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getAllByRole('menu')).toHaveLength(1)
  })

  it('WorldSwitchBar exposes progressbar only while switching', () => {
    const { rerender } = render(<WorldSwitchBar />)
    expect(screen.queryByRole('progressbar', { name: 'Switching' })).toBeNull()

    useWorld.setState({ switching: true })
    rerender(<WorldSwitchBar />)
    expect(screen.getByRole('progressbar', { name: 'Switching' })).toBeTruthy()
  })

  it('SystemPick renders status role with accurate card count', () => {
    useDashboardStore.setState({ snapshot: { projects: [{ project: { id: 'a' } }, { project: { id: 'b' } }] } as never })
    render(<SystemPick />)
    expect(screen.getByRole('status').textContent).toContain('2 cards are in this view')
  })
})
