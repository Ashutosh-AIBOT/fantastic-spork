// @vitest-environment jsdom
import { render, fireEvent, screen, within, cleanup, waitFor } from '@testing-library/react'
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
import { useNavChain } from '../../src/renderer/src/lib/nav-chain'
import { useSpecialCardUi } from '../../src/renderer/src/lib/special-card-ui'

describe('Top navbar: mode, working space, profile and card buttons', () => {
  beforeEach(() => {
    localStorage.clear()
    useCosmos.setState({ path: HOME_PATH, observatoryOpen: true }); useNavChain.setState({ depth: 4, observatoryCard: false }); useSpecialCardUi.getState().closeSpecialCard()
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
    expect(screen.getByTestId('profile-dropdown-profile-card').textContent).toContain('Profile Home card')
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
    expect(topBtn.textContent).toContain('Profile Home card')
    expect(topBtn.textContent).toContain('✓')
    expect(topBtn.className).toContain('is-selected')

    const projectCardsSection = screen.getByTestId('profile-dropdown-project-cards')
    expect(projectCardsSection.textContent).toContain('Project Cards (L12) (2)')
    expect(projectCardsSection.textContent).not.toContain('Profile Home (Ashutosh)')
  })

  it('Observatory opens only D7; each dropdown shows after a pick above it, opens that pick\'s own card, and the ✓ sits where you clicked', async () => {
    useCosmos.setState({ path: HOME_PATH, observatoryOpen: false })
    const onSelectCompany = vi.fn()
    render(<OmniboxBar {...baseProps} onSelectCompany={onSelectCompany} />)
    const tick = (id: string): boolean => (screen.getByTestId(id).textContent ?? '').includes('✓')
    for (const id of ['observatory-btn', 'people-btn', 'nav-mode-btn', 'company-btn', 'profile-selector-btn']) expect(screen.queryByTestId(id)).toBeNull()

    // D6 → Observatory: only D7, nothing below is chosen; the Observatory card shows (never Profile Home or a project).
    fireEvent.click(screen.getByTestId('cosmos-celestial')); fireEvent.click(screen.getByTestId('cosmos-open-observatory'))
    expect(screen.getByTestId('observatory-btn')).toBeTruthy()
    for (const id of ['people-btn', 'nav-mode-btn', 'company-btn', 'profile-selector-btn']) expect(screen.queryByTestId(id)).toBeNull()
    expect(useSpecialCardUi.getState().activeKind).toBe('place')
    fireEvent.click(screen.getByTestId('observatory-btn'))
    expect(tick('observatory-places-top')).toBe(true)
    expect(tick('observatory-people')).toBe(false)

    // D7 → Earthly Being: D8 shows with its Place card; the ✓ moves from the card button to the row.
    fireEvent.click(screen.getByTestId('observatory-people'))
    await waitFor(() => expect(useSpecialCardUi.getState()).toMatchObject({ activeKind: 'place', placeId: 'people' }))
    expect(screen.getByTestId('people-btn')).toBeTruthy()
    expect(screen.queryByTestId('nav-mode-btn')).toBeNull()
    fireEvent.click(screen.getByTestId('observatory-btn'))
    expect(tick('observatory-places-top')).toBe(false)
    expect(tick('observatory-people')).toBe(true)
    fireEvent.keyDown(document, { key: 'Escape' })

    // D8 → a person: D9 shows, their Identity card opens; D9's card button has the ✓, no workspace row yet.
    fireEvent.click(screen.getByTestId('people-btn')); fireEvent.click(screen.getByTestId('people-person-u1'))
    expect(useSpecialCardUi.getState().activeKind).toBe('identity')
    expect(screen.queryByTestId('company-btn')).toBeNull()
    fireEvent.click(screen.getByTestId('nav-mode-btn'))
    expect(tick('nav-mode-identity-card')).toBe(true)
    expect(tick('nav-mode-workspace-comp-1')).toBe(false)

    // D9 → a workspace: D10 shows, the Workspace card opens, the ✓ moves to that row.
    fireEvent.click(screen.getByTestId('nav-mode-workspace-comp-1'))
    expect(onSelectCompany).toHaveBeenCalledTimes(1)
    expect(useSpecialCardUi.getState().activeKind).toBe('workspace')
    expect(screen.getByTestId('company-btn')).toBeTruthy()
    expect(screen.queryByTestId('profile-selector-btn')).toBeNull()
    fireEvent.click(screen.getByTestId('nav-mode-btn'))
    expect(tick('nav-mode-identity-card')).toBe(false)
    expect(tick('nav-mode-workspace-comp-1')).toBe(true)
    fireEvent.keyDown(document, { key: 'Escape' })

    // D10 → a profile: D11 shows and Profile Home opens directly (never L10 Profile Card).
    fireEvent.click(screen.getByTestId('company-btn')); fireEvent.click(screen.getByTestId('company-profile-prof-1'))
    expect(useSpecialCardUi.getState().activeKind).toBeNull()
    expect(screen.getByTestId('profile-selector-btn')).toBeTruthy()

    // Re-opening Observatory clears every pick below it again.
    fireEvent.click(screen.getByTestId('cosmos-celestial')); fireEvent.click(screen.getByTestId('cosmos-open-observatory'))
    for (const id of ['people-btn', 'nav-mode-btn', 'company-btn', 'profile-selector-btn']) expect(screen.queryByTestId(id)).toBeNull()
  })

  it('D9 lists Workspaces and Companies as two sections', () => {
    render(<OmniboxBar {...baseProps} companies={[mockCompany, { id: 'vp-mc-acme', name: 'Acme Co', createdAt: '', updatedAt: '' }]} />)
    fireEvent.click(screen.getByTestId('nav-mode-btn'))
    const text = (sel: string): string[] => Array.from(document.querySelectorAll(sel)).map((e) => e.textContent ?? '')
    expect(text('.cosmic-dd-section')).toEqual(expect.arrayContaining(['Workspaces · 1', 'Companies · 1']))
    expect(screen.getByTestId('nav-mode-workspace-comp-1').textContent).toContain('Orbit Tech Inc')
    expect(screen.getByTestId('nav-mode-workspace-vp-mc-acme').textContent).toContain('Acme Co')
  })
})
