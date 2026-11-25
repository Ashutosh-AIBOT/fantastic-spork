// @vitest-environment jsdom
import { render, fireEvent, screen, within, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { OmniboxBar } from '../../src/renderer/src/components/browser/OmniboxBar'
import type { Company } from '../../src/shared/company-contract'
import type { DashboardProject } from '../../src/shared/dashboard-contract'
import type { Profile } from '../../src/shared/types'

describe('Top navbar: mode, working space, profile and card buttons', () => {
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

  it('shows four buttons in Working Space mode: mode, working space, profile, card (the last two unchanged)', () => {
    render(<OmniboxBar {...baseProps} />)
    expect(screen.getByTestId('nav-mode-btn').textContent).toContain('Working Space')
    expect(screen.getByTestId('company-btn').textContent).toContain('Orbit Tech Inc')
    expect(screen.getByRole('button', { name: /profile selector/i }).textContent).toContain('Ashutosh-Profile')
    expect(screen.getByRole('button', { name: /project card selector/i }).textContent).toContain('ashutosh-test-02')
  })

  it('the working space button lists working spaces and selects one', () => {
    const onSelectCompany = vi.fn()
    const other = { id: 'comp-2', name: 'Beta Co', createdAt: '', updatedAt: '' }
    render(<OmniboxBar {...baseProps} companies={[mockCompany, other]} onSelectCompany={onSelectCompany} />)
    fireEvent.click(screen.getByTestId('company-btn'))
    fireEvent.click(screen.getByText('🏢 Beta Co'))
    expect(onSelectCompany).toHaveBeenCalledWith(other)
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('the card dropdown has one section per card type, each with its own cards', () => {
    const mixed = [...mockProjects, { ...mockProjects[0], id: 'proj-3', name: 'blog-calendar', cardType: 'content_creation' as const }]
    render(<OmniboxBar {...baseProps} allProjects={mixed} />)
    fireEvent.click(screen.getByRole('button', { name: /project card selector/i }))
    const free = screen.getByTestId('card-section-freelance'); const content = screen.getByTestId('card-section-content_creation')
    expect(within(free).getByText('design-system-v2')).toBeTruthy()
    expect(within(free).queryByText('blog-calendar')).toBeNull()
    expect(within(content).getByText('blog-calendar')).toBeTruthy()
  })

  it('renders profile and project card buttons in top navbar', () => {
    const { container } = render(<OmniboxBar {...baseProps} />)
    const profileBtn = screen.getByRole('button', { name: /profile selector/i })
    const cardBtn = screen.getByRole('button', { name: /project card selector/i })

    expect(profileBtn).toBeTruthy()
    expect(cardBtn).toBeTruthy()
    expect(profileBtn.textContent).toContain('Ashutosh-Profile')
    expect(cardBtn.textContent).toContain('ashutosh-test-02')

    // Verify .cosmic-navbar-selectors-group is NOT inside .cosmic-tabs-scroll-area
    const scrollArea = container.querySelector('.cosmic-tabs-scroll-area')
    const selectorsGroup = container.querySelector('.cosmic-navbar-selectors-group')
    expect(scrollArea).toBeTruthy()
    expect(selectorsGroup).toBeTruthy()
    expect(scrollArea?.contains(selectorsGroup)).toBe(false)
  })

  it('toggles profile dropdown menu and displays working space header and profile items', () => {
    const onSelectProfile = vi.fn()
    render(<OmniboxBar {...baseProps} onSelectProfile={onSelectProfile} />)

    const profileBtn = screen.getByRole('button', { name: /profile selector/i })
    expect(screen.queryByRole('menu')).toBeNull()

    // Click to open
    fireEvent.click(profileBtn)
    expect(screen.getByRole('menu')).toBeTruthy()
    expect(screen.getByText('🏢 Orbit Tech Inc')).toBeTruthy()
    expect(screen.getByText('▦ All Profiles')).toBeTruthy()
    expect(screen.getByText('👤 Secondary-Profile')).toBeTruthy()

    // Select secondary profile
    fireEvent.click(screen.getByText('👤 Secondary-Profile'))
    expect(onSelectProfile).toHaveBeenCalledWith(mockProfiles[1])
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('toggles project card dropdown and calls onSelectProject with selected card id', () => {
    const onSelectProject = vi.fn()
    render(<OmniboxBar {...baseProps} onSelectProject={onSelectProject} />)

    const cardBtn = screen.getByRole('button', { name: /project card selector/i })
    fireEvent.click(cardBtn)

    const menu = screen.getByRole('menu')
    expect(menu).toBeTruthy()
    expect(within(menu).getByText(/Freelancing Project \(2\)/)).toBeTruthy() // the card dropdown lists cards in sections by type
    expect(within(menu).getByText('ashutosh-test-02')).toBeTruthy()
    expect(within(menu).getByText('design-system-v2')).toBeTruthy()
    expect(within(menu).getByText('[Acme-Corp]')).toBeTruthy()

    // Click second card
    fireEvent.click(within(menu).getByText('design-system-v2'))
    expect(onSelectProject).toHaveBeenCalledWith('proj-2')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('opening card selector closes profile selector, and pressing Escape closes active dropdown', () => {
    render(<OmniboxBar {...baseProps} />)
    const profileBtn = screen.getByRole('button', { name: /profile selector/i })
    const cardBtn = screen.getByRole('button', { name: /project card selector/i })

    // Open profile
    fireEvent.click(profileBtn)
    expect(screen.getByText('👤 Secondary-Profile')).toBeTruthy()

    // Open card -> closes profile
    fireEvent.click(cardBtn)
    expect(screen.queryByText('👤 Secondary-Profile')).toBeNull()
    expect(screen.getByText('design-system-v2')).toBeTruthy()

    // Press Escape -> closes card menu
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
    expect(projectCardsSection.textContent).toContain('Project Cards (2)')
    expect(projectCardsSection.textContent).not.toContain('Profile Home (Ashutosh)')
  })
})
