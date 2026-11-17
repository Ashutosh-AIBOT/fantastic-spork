// @vitest-environment jsdom
import { render, fireEvent, screen, within, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { OmniboxBar } from '../../src/renderer/src/components/browser/OmniboxBar'
import type { Company } from '../../src/shared/company-contract'
import type { DashboardProject } from '../../src/shared/dashboard-contract'
import type { Profile } from '../../src/shared/types'

describe('Top navbar: mode button and company picker', () => {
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

  it('shows the Home / Company button and the company picker, in that order, left of the tabs', () => {
    const { container } = render(<OmniboxBar {...baseProps} />)
    const mode = screen.getByTestId('nav-mode-btn')
    const picker = screen.getByTestId('company-picker-btn')
    expect(mode.textContent).toContain('Company')
    expect(picker.textContent).toContain('Orbit Tech Inc › Ashutosh-Profile › ashutosh-test-02')
    const group = container.querySelector('.cosmic-navbar-selectors-group')!
    expect(group.firstElementChild?.contains(mode)).toBe(true)
    expect(container.querySelector('.cosmic-tabs-scroll-area')?.contains(group)).toBe(false)
  })

  it('opens the picker: search, All profiles, profiles, cards in sections by type with the client name', () => {
    render(<OmniboxBar {...baseProps} />)
    expect(screen.queryByRole('menu')).toBeNull()
    fireEvent.click(screen.getByTestId('company-picker-btn'))
    const menu = screen.getByRole('menu')
    expect(within(menu).getByLabelText('Search cards and profiles')).toBeTruthy()
    expect(within(menu).getByText('▦ All profiles')).toBeTruthy()
    expect(within(menu).getByText(/Ashutosh-Profile/)).toBeTruthy()
    expect(within(menu).getByText(/Secondary-Profile/)).toBeTruthy()
    expect(within(menu).getByText('No cards yet')).toBeTruthy()
    expect(within(menu).getByText(/Freelancing/)).toBeTruthy()
    expect(within(menu).getByText('ashutosh-test-02')).toBeTruthy()
    expect(within(menu).getByText('[Acme-Corp]')).toBeTruthy()
  })

  it('choosing a profile or a card calls the existing handlers and closes the picker', () => {
    const onSelectProfile = vi.fn(); const onSelectProject = vi.fn()
    render(<OmniboxBar {...baseProps} onSelectProfile={onSelectProfile} onSelectProject={onSelectProject} />)
    fireEvent.click(screen.getByTestId('company-picker-btn'))
    fireEvent.click(screen.getByText(/Secondary-Profile/))
    expect(onSelectProfile).toHaveBeenCalledWith(mockProfiles[1])
    fireEvent.click(within(screen.getByRole('menu')).getByText('All profiles', { exact: false }))
    expect(onSelectProfile).toHaveBeenLastCalledWith(null)
    fireEvent.click(within(screen.getByRole('menu')).getByText('design-system-v2'))
    expect(onSelectProject).toHaveBeenCalledWith('proj-2')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('searches, and Escape closes the picker', () => {
    render(<OmniboxBar {...baseProps} />)
    fireEvent.click(screen.getByTestId('company-picker-btn'))
    fireEvent.change(screen.getByLabelText('Search cards and profiles'), { target: { value: 'design' } })
    const menu = screen.getByRole('menu')
    expect(within(menu).getByText('design-system-v2')).toBeTruthy()
    expect(within(menu).queryByText('ashutosh-test-02')).toBeNull()
    fireEvent.change(screen.getByLabelText('Search cards and profiles'), { target: { value: 'zzz' } })
    expect(screen.getByText('Nothing matches your search.')).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
  })
})
