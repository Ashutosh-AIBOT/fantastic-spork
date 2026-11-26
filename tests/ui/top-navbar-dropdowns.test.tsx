// @vitest-environment jsdom
import { render, fireEvent, screen, within, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { OmniboxBar } from '../../src/renderer/src/components/browser/OmniboxBar'
import { useCosmos, useObservatory } from '../../src/renderer/src/lib/cosmos'
import { useNavMode } from '../../src/renderer/src/lib/nav-mode'
import { usePeople } from '../../src/renderer/src/lib/people'
import { useProfileStore } from '../../src/renderer/src/hooks/useProfiles'
import { HOME_PATH } from '../../src/shared/cosmos'
import type { Company } from '../../src/shared/company-contract'
import type { DashboardProject } from '../../src/shared/dashboard-contract'
import type { Profile } from '../../src/shared/types'

describe('Top navbar: mode, working space, profile and card buttons', () => {
  beforeEach(() => {
    localStorage.clear()
    useCosmos.setState({ path: HOME_PATH, observatoryOpen: true })
    useObservatory.setState({ view: 'people' })
    usePeople.setState({ people: [{ id: 'u1', name: 'Ashutosh', planetId: 'earth', createdAt: '' }], activeId: 'u1', loaded: true })
    useProfileStore.setState({ profiles: mockProfiles, activeProfileId: 'prof-1' })
    useNavMode.setState({ mode: 'company' })
  })
  afterEach(cleanup)

  const mockCompany: Company = {
    id: 'comp-1',
    name: 'Orbit Tech Inc',
    createdAt: '',
    updatedAt: ''
  }

  const mockProfiles: Profile[] = [
    {
      id: 'prof-1',
      companyId: 'comp-1',
      displayName: 'Ashutosh-Profile',
      customName: 'Ashutosh-Profile',
      avatarColor: '#f97316',
      createdAt: '',
      googleAuthStatus: 'not-signed-in',
      muted: false,
      accountScope: 'individual',
      apps: {} as any
    },
    {
      id: 'prof-2',
      companyId: 'comp-1',
      displayName: 'Secondary-Profile',
      customName: 'Secondary-Profile',
      avatarColor: '#6366f1',
      createdAt: '',
      googleAuthStatus: 'not-signed-in',
      muted: false,
      accountScope: 'individual',
      apps: {} as any
    }
  ]

  const mockProjects: DashboardProject[] = [
    {
      id: 'proj-1',
      name: 'ashutosh-test-02',
      clientName: 'Client-Alpha',
      profileId: 'prof-1',
      teamId: 'team-1',
      appId: 'slack',
      tokenSource: 'oauth',
      monitors: [],
      cardType: 'freelance',
      createdAt: ''
    },
    {
      id: 'proj-2',
      name: 'design-system-v2',
      clientName: 'Acme-Corp',
      profileId: 'prof-1',
      teamId: 'team-2',
      appId: 'slack',
      tokenSource: 'oauth',
      monitors: [],
      cardType: 'freelance',
      createdAt: ''
    }
  ]

  const baseProps = {
    currentUrl: 'cosmic://newtab',
    activeCompany: mockCompany,
    companies: [mockCompany],
    activeProfile: mockProfiles[0],
    profiles: mockProfiles,
    activeProjectId: 'proj-1',
    activeProjectName: 'ashutosh-test-02',
    allProjects: mockProjects,
    onNavigate: vi.fn(),
    onGoBack: vi.fn(),
    onGoForward: vi.fn(),
    onReload: vi.fn(),
    onSelectCompany: vi.fn(),
    onCreateCompany: vi.fn().mockResolvedValue(undefined),
    onSelectProfile: vi.fn(),
    onSelectProject: vi.fn(),
    onToggleFullScreen: vi.fn(),
    onOpenObservability: vi.fn()
  }

  it('shows D9 Identity, D10 Workspace, and D11 Profile buttons in Working Space mode', () => {
    render(<OmniboxBar {...baseProps} />)
    expect(screen.getByTestId('nav-mode-btn').textContent).toContain('Ashutosh')
    expect(screen.getByTestId('company-btn').textContent).toContain('Orbit Tech Inc')
    expect(screen.getByRole('button', { name: /profile selector/i }).textContent).toContain('Ashutosh-Profile')
  })

  it('D10 workspace dropdown lists profiles and selects one', () => {
    const onSelectProfile = vi.fn()
    render(<OmniboxBar {...baseProps} onSelectProfile={onSelectProfile} />)
    fireEvent.click(screen.getByTestId('company-btn'))
    expect(screen.getByText(/^Profiles \/ Accounts · \d+$/)).toBeTruthy() // P18: section heading with its count
    fireEvent.click(screen.getByText('🙂 Secondary-Profile'))
    expect(onSelectProfile).toHaveBeenCalledWith(mockProfiles[1])
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('D11 profile dropdown lists project cards for the active profile', () => {
    const mixed = [...mockProjects, { ...mockProjects[0], id: 'proj-3', name: 'blog-calendar', cardType: 'content_creation' as const }]
    render(<OmniboxBar {...baseProps} allProjects={mixed} />)
    fireEvent.click(screen.getByRole('button', { name: /profile selector/i }))
    const section = screen.getByTestId('profile-dropdown-project-cards')
    expect(within(section).getByText(/design-system-v2/)).toBeTruthy()
    expect(within(section).getByText(/blog-calendar/)).toBeTruthy()
  })

  it('renders D10 and D11 buttons in top navbar outside tabs scroll area', () => {
    const { container } = render(<OmniboxBar {...baseProps} />)
    const profileBtn = screen.getByRole('button', { name: /profile selector/i })
    const companyBtn = screen.getByTestId('company-btn')

    expect(profileBtn).toBeTruthy()
    expect(companyBtn).toBeTruthy()
    expect(profileBtn.textContent).toContain('Ashutosh-Profile')
    expect(companyBtn.textContent).toContain('Orbit Tech Inc')

    // Verify .cosmic-navbar-selectors-group is NOT inside .cosmic-tabs-scroll-area
    const scrollArea = container.querySelector('.cosmic-tabs-scroll-area')
    const selectorsGroup = container.querySelector('.cosmic-navbar-selectors-group')
    expect(scrollArea).toBeTruthy()
    expect(selectorsGroup).toBeTruthy()
    expect(scrollArea?.contains(selectorsGroup)).toBe(false)
  })

  it('toggles D11 profile dropdown menu and displays Profile Home and Project Cards (L12)', () => {
    const onSelectProject = vi.fn()
    render(<OmniboxBar {...baseProps} onSelectProject={onSelectProject} />)

    const profileBtn = screen.getByRole('button', { name: /profile selector/i })
    expect(screen.queryByRole('menu')).toBeNull()

    fireEvent.click(profileBtn)
    expect(screen.getByRole('menu')).toBeTruthy()
    expect(screen.getByTestId('profile-dropdown-profile-card').textContent).toContain('🏠 Profile Home')
    expect(screen.getByTestId('profile-dropdown-project-cards').textContent).toContain('Project Cards (L12) (2)')

    fireEvent.click(within(screen.getByTestId('profile-dropdown-project-cards')).getByText(/design-system-v2/))
    expect(onSelectProject).toHaveBeenCalledWith('proj-2')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('opening D11 profile selector closes D10 company selector, and pressing Escape closes active dropdown', () => {
    render(<OmniboxBar {...baseProps} />)
    const companyBtn = screen.getByTestId('company-btn')
    const profileBtn = screen.getByRole('button', { name: /profile selector/i })

    // Open D10 workspace/profile selector
    fireEvent.click(companyBtn)
    expect(screen.getByText('🙂 Secondary-Profile')).toBeTruthy()

    // Open D11 -> closes D10 (real browser click fires mouseDown then click)
    fireEvent.mouseDown(profileBtn)
    fireEvent.click(profileBtn)
    expect(screen.queryByText('🙂 Secondary-Profile')).toBeNull()
    expect(screen.getByTestId('profile-dropdown-profile-card')).toBeTruthy()

    // Press Escape -> closes D11 menu
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('shows Profile Home button at top of profile dropdown without duplicating it under Project Cards', () => {
    const profileHomeProject: DashboardProject = {
      id: 'vp-ashutosh-card-profilehome',
      name: 'Profile Home (Ashutosh)',
      clientName: 'Ashutosh',
      profileId: 'prof-1',
      teamId: 'team-home',
      appId: 'slack',
      tokenSource: 'oauth',
      monitors: [],
      cardType: 'smart_ai',
      createdAt: ''
    }
    render(
      <OmniboxBar
        {...baseProps}
        activeProjectId="vp-ashutosh-card-profilehome"
        activeProjectName="Profile Home (Ashutosh)"
        allProjects={[...mockProjects, profileHomeProject]}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: /profile selector/i }))

    const topBtn = screen.getByTestId('profile-dropdown-profile-card')
    expect(topBtn.textContent).toContain('🏠 Profile Home')
    expect(topBtn.textContent).toContain('✓')
    expect(topBtn.className).toContain('is-selected')

    const projectCardsSection = screen.getByTestId('profile-dropdown-project-cards')
    expect(projectCardsSection.textContent).toContain('Project Cards (L12) (2)')
    expect(projectCardsSection.textContent).not.toContain('Profile Home (Ashutosh)')
  })

  it('hides D7–D11 until Observatory is clicked in D6, and D9 workspace selection calls onSelectCompany', () => {
    useCosmos.setState({ path: HOME_PATH, observatoryOpen: false })
    const onSelectCompany = vi.fn()
    render(<OmniboxBar {...baseProps} onSelectCompany={onSelectCompany} />)

    expect(screen.getByTestId('cosmos-celestial')).toBeTruthy()
    for (const id of ['observatory-btn', 'people-btn', 'nav-mode-btn', 'company-btn', 'profile-selector-btn']) {
      expect(screen.queryByTestId(id)).toBeNull()
    }

    fireEvent.click(screen.getByTestId('cosmos-celestial'))
    fireEvent.click(screen.getByTestId('cosmos-open-observatory'))

    for (const id of ['observatory-btn', 'people-btn', 'nav-mode-btn', 'company-btn', 'profile-selector-btn']) {
      expect(screen.getByTestId(id)).toBeTruthy()
    }

    fireEvent.click(screen.getByTestId('nav-mode-btn'))
    const firstWs = screen.getAllByRole('menuitemradio')[0]!
    fireEvent.click(firstWs)
    expect(onSelectCompany).toHaveBeenCalledTimes(1)
  })
})
