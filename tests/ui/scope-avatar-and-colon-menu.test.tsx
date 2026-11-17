// @vitest-environment jsdom
import { render, fireEvent, screen, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { ScopeAvatarMenu } from '../../src/renderer/src/components/browser/ScopeAvatarMenu'
import { ChromiumColonMenu } from '../../src/renderer/src/components/browser/ChromiumColonMenu'
import type { Company } from '../../src/shared/company-contract'
import type { Profile } from '../../src/shared/types'
import type { DashboardProject } from '../../src/shared/dashboard-contract'

describe('ScopeAvatarMenu and ChromiumColonMenu Scope Separation', () => {
  afterEach(cleanup)
  const mockCompany: Company = {
    id: 'comp-1',
    name: 'ASHUTOSH2.0',
    createdAt: '',
    updatedAt: ''
  }

  const mockActiveProfile: Profile = {
    id: 'prof-1',
    displayName: 'Ashutosh-profile',
    customName: 'Ashutosh-profile',
    avatarColor: '#f97316',
    createdAt: '',
    googleAuthStatus: 'not-signed-in',
    muted: false,
    apps: {} as any,
    customLinks: []
  }

  const mockProjects: DashboardProject[] = [
    {
      id: 'card-1',
      name: 'Ashutosh-testing',
      clientName: 'Client-1',
      profileId: 'prof-1',
      teamId: 'team-1',
      appId: 'slack',
      tokenSource: 'oauth',
      monitors: [],
      cardType: 'freelance',
      createdAt: ''
    },
    {
      id: 'card-2',
      name: 'Other-Project',
      clientName: 'Client-2',
      profileId: 'prof-other',
      teamId: 'team-2',
      appId: 'slack',
      tokenSource: 'oauth',
      monitors: [],
      cardType: 'freelance',
      createdAt: ''
    }
  ]

  it('ScopeAvatarMenu: renders profile header, quick actions with 6 buttons, directly listed working spaces, and no project cards row or duplicate manage profiles', async () => {
    const handleSelectProject = vi.fn()
    const handleOpenObservability = vi.fn()
    const handleOpenSettings = vi.fn()
    const handleNewProject = vi.fn()
    const handleObserver = vi.fn()
    const handleAddProfile = vi.fn()
    const handleProfilesHub = vi.fn()
    const handleRenameProject = vi.fn().mockResolvedValue(undefined)
    const handleSelectCompany = vi.fn()

    render(
      <ScopeAvatarMenu
        activeCompany={mockCompany}
        companies={[mockCompany]}
        activeProfile={mockActiveProfile}
        profiles={[mockActiveProfile]}
        allProjects={mockProjects}
        onSelectProject={handleSelectProject}
        onSelectCompany={handleSelectCompany}
        onCreateCompany={vi.fn().mockResolvedValue(undefined)}
        onSelectProfile={vi.fn()}
        onOpenObservability={handleOpenObservability}
        onOpenSettings={handleOpenSettings}
        onNewProject={handleNewProject}
        onObserver={handleObserver}
        onOpenAddProfile={handleAddProfile}
        onOpenProfilesHub={handleProfilesHub}
        onRenameProject={handleRenameProject}
        sidebarButtons={{
          newProject: true,
          newProfile: true,
          observer: true,
          profilesHub: true
        }}
      />
    )

    // Open avatar menu
    const avatarBtn = screen.getByRole('button', { name: 'Profile and account menu' })
    expect(avatarBtn).toBeTruthy()
    fireEvent.click(avatarBtn)

    expect(screen.getAllByText('Ashutosh-profile').length).toBeGreaterThanOrEqual(2) // header + the Profile section
    expect(screen.getAllByText('ASHUTOSH2.0').length).toBeGreaterThanOrEqual(1)


    // 3. Sections in order: mode, working space, cards type, profile, card, settings. No Add Website entry.
    for (const title of ['Working Space', 'Working Space Name', 'Cards Type', 'Profile', 'Card', 'Settings']) {
      expect(screen.getByTestId(`menu-section-${title.toLowerCase().replace(/\s+/g, '-')}`)).toBeTruthy()
    }
    expect(screen.getByRole('button', { name: /Settings/i })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /\+ Website/i })).toBeNull()
    expect(screen.getByRole('button', { name: /\+ Profile/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Observer/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Profiles Hub/i })).toBeTruthy()

    // "+ New Card" lists every card type; '+ Freelancer Project Card' is in it
    fireEvent.click(screen.getByTestId('menu-new-card'))
    expect(screen.getByTestId('menu-new-card-list').querySelectorAll('button').length).toBeGreaterThanOrEqual(17)
    fireEvent.click(screen.getByRole('button', { name: /\+ Freelancer Project Card/i }))
    expect(handleNewProject).toHaveBeenCalled()

    // Reopen menu
    fireEvent.click(avatarBtn)

    // 4. Profile tools & Company Observability
    const compObsBtn = screen.getByRole('button', { name: /Working Space Observability/i })
    expect(compObsBtn).toBeTruthy()
    fireEvent.click(compObsBtn)
    expect(handleOpenObservability).toHaveBeenCalled()

    // Reopen menu
    fireEvent.click(avatarBtn)

    // 5. Working spaces listed directly with a check mark, and + New Working Space
    expect(screen.getByText('Working Space Name')).toBeTruthy()
    expect(screen.getByRole('button', { name: /\+ New Working Space/i })).toBeTruthy()
    expect(screen.queryByText(/Other Cosmic Profiles/i)).toBeNull()
    expect(screen.queryByText(/Company/)).toBeNull()
    const compItem = screen.getByRole('button', { name: /ASHUTOSH2.0/i })
    expect(compItem).toBeTruthy()
    expect(screen.getAllByText('✓').length).toBeGreaterThanOrEqual(1)

    // 6. Verify duplicate bottom buttons are removed
    expect(screen.queryByRole('button', { name: 'Manage profiles' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Add Cosmic profile' })).toBeNull()
    expect(screen.queryByRole('button', { name: /Switch company/i })).toBeNull()
  })

  it('ScopeAvatarMenu: switches working space when clicking an inactive working space', () => {
    const handleSelectCompany = vi.fn()
    const mockCompany2: Company = {
      id: 'comp-2',
      name: 'Second Working Space',
      createdAt: '',
      updatedAt: ''
    }

    render(
      <ScopeAvatarMenu
        activeCompany={mockCompany}
        companies={[mockCompany, mockCompany2]}
        activeProfile={mockActiveProfile}
        profiles={[mockActiveProfile]}
        onSelectCompany={handleSelectCompany}
        onCreateCompany={vi.fn().mockResolvedValue(undefined)}
        onSelectProfile={vi.fn()}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Profile and account menu' }))
    const comp2Btn = screen.getByRole('button', { name: /Second Working Space/i })
    expect(comp2Btn).toBeTruthy()
    fireEvent.click(comp2Btn)
    expect(handleSelectCompany).toHaveBeenCalledWith(mockCompany2)
  })

  it('ChromiumColonMenu: renders Application Observability and Zoom controls only', () => {
    const handleObserver = vi.fn()
    const handleToggleFullScreen = vi.fn()

    render(
      <ChromiumColonMenu
        onObserver={handleObserver}
        onToggleFullScreen={handleToggleFullScreen}
      />
    )

    // Open colon menu
    fireEvent.click(screen.getByRole('button', { name: 'Browser menu' }))

    // 1. Whole-application observability
    const appObsBtn = screen.getByRole('button', { name: /Application Observability/i })
    expect(appObsBtn).toBeTruthy()
    expect(screen.getByText('Whole App')).toBeTruthy()
    fireEvent.click(appObsBtn)
    expect(handleObserver).toHaveBeenCalled()

    // Reopen colon menu
    fireEvent.click(screen.getByRole('button', { name: 'Browser menu' }))

    // 2. Zoom controls
    expect(screen.getByText('Zoom')).toBeTruthy()
    expect(screen.getByText('100%')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(screen.getByText('110%')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }))
    expect(screen.getByText('100%')).toBeTruthy()

    // Full screen
    fireEvent.click(screen.getByRole('button', { name: 'Full screen' }))
    expect(handleToggleFullScreen).toHaveBeenCalled()

    // 3. Confirm absence of company-level influence or redundant items
    expect(screen.queryByRole('button', { name: /Working Space Observability/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /Add Website/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /New Project Card/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /New tab/i })).toBeNull()
  })
})
