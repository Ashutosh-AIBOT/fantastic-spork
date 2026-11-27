// @vitest-environment jsdom
import { render, fireEvent, screen, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useDomainPick } from '../../src/renderer/src/lib/domain-pick'
import { OmniboxBar } from '../../src/renderer/src/components/browser/OmniboxBar'
import { DomainsButton } from '../../src/renderer/src/components/browser/nav-mode/DomainsButton'
import { CardDropdown } from '../../src/renderer/src/components/browser/omnibox-bar/CardDropdown'
import { useCosmos, useObservatory } from '../../src/renderer/src/lib/cosmos'
import { usePeople } from '../../src/renderer/src/lib/people'
import { HOME_PATH } from '../../src/shared/cosmos'
import type { Company } from '../../src/shared/company-contract'
import type { DashboardProject } from '../../src/shared/dashboard-contract'
import type { Profile } from '../../src/shared/types'
import { useNavChain } from '../../src/renderer/src/lib/nav-chain'

const company: Company = { id: 'comp-1', name: 'Orbit Tech Inc', createdAt: '', updatedAt: '' }
const mk = (id: string, accountScope: Profile['accountScope']): Profile => ({
  id, displayName: id, customName: id, avatarColor: '#fff', createdAt: '', googleAuthStatus: 'not-signed-in',
  muted: false, apps: {} as any, companyId: 'comp-1', accountScope
})
const card = (id: string, profileId: string): DashboardProject => ({
  id, name: `card-${id}`, clientName: 'c', profileId, teamId: 't', appId: 'slack', tokenSource: 'oauth', monitors: [], cardType: 'freelance', createdAt: ''
} as DashboardProject)

const profiles = [mk('obs', 'observer'), mk('glob', 'global'), mk('indie', 'individual'), mk('glob-empty', 'global')]
const projects = [card('c-obs', 'obs'), card('c-glob', 'glob'), card('c-indie', 'indie')]

function setup(active: Profile | null, extra: Record<string, unknown> = {}) {
  const onSelectProfile = vi.fn(); const onSelectProject = vi.fn(); const onObserver = vi.fn()
  render(
    <>
      <DomainsButton locked={active?.accountScope === 'observer' || active?.accountScope === 'global'} />
      <OmniboxBar
        currentUrl="cosmic://newtab" activeCompany={company} companies={[company]} activeProfile={active} profiles={profiles}
        activeProjectId={null} activeProjectName={null} allProjects={projects.filter((p) => !active || p.profileId === active.id)}
        onNavigate={vi.fn()} onGoBack={vi.fn()} onGoForward={vi.fn()} onReload={vi.fn()} onSelectCompany={vi.fn()}
        onCreateCompany={vi.fn().mockResolvedValue(undefined)} onSelectProfile={onSelectProfile} onSelectProject={onSelectProject}
        onToggleFullScreen={vi.fn()} onOpenObservability={vi.fn()} onObserver={onObserver} {...extra}
      />
    </>
  )
  return { onSelectProfile, onSelectProject, onObserver }
}
const openCards = (): void => { fireEvent.click(screen.getByTestId('profile-selector-btn')) }

describe('Top navbar: card dropdown for each kind of profile', () => {
  beforeEach(() => {
    useCosmos.setState({ path: HOME_PATH, observatoryOpen: true }); useNavChain.setState({ depth: 4 })
    useObservatory.setState({ view: 'people' })
    usePeople.setState({ people: [{ id: 'u1', name: 'Asha', planetId: 'earth', createdAt: '' }], activeId: 'u1', loaded: true })
  })
  afterEach(() => { cleanup(); useDomainPick.setState({ byCard: {}, filter: null }) })

  it('Observer profile: CardDropdown entry is the profile ("obs"), not a project card', () => {
    const onObserver = vi.fn(); const onSelectProject = vi.fn()
    render(
      <CardDropdown
        c={{ activeProjectName: 'obs', activeProjectId: null, onSelectProject, onObserver, cardDropdownOpen: true, setCardDropdownOpen: vi.fn(), setProfileDropdownOpen: vi.fn(), cardDropdownRef: { current: null } } as any}
        visibleCards={[]}
        special
        specialKind="observer"
        specialName="obs"
        domainFiltered={false}
      />
    )
    const entry = screen.getByTestId('card-profile-entry')
    expect(entry.textContent).toContain('obs')
    expect(screen.queryByText('card-c-obs')).toBeNull()
    fireEvent.click(entry)
    expect(onObserver).toHaveBeenCalled()
    expect(onSelectProject).not.toHaveBeenCalled()
  })

  it('Global profile: CardDropdown shows the profile name as its one entry', () => {
    render(
      <CardDropdown
        c={{ activeProjectName: 'glob', activeProjectId: null, onSelectProject: vi.fn(), onObserver: vi.fn(), cardDropdownOpen: true, setCardDropdownOpen: vi.fn(), setProfileDropdownOpen: vi.fn(), cardDropdownRef: { current: null } } as any}
        visibleCards={[]}
        special
        specialKind="global"
        specialName="glob"
        domainFiltered={false}
      />
    )
    expect(screen.getByTestId('card-profile-entry').textContent).toContain('glob')
    expect(screen.queryByText('card-c-glob')).toBeNull()
  })

  it('the Domains button is always there; for Observer and Global it only offers All Domains', () => {
    useDomainPick.setState({ byCard: {}, filter: 3 })
    setup(profiles[0]!)
    expect(screen.getByTestId('domains-btn').textContent).toContain('All Domains')
    fireEvent.click(screen.getByTestId('domains-btn'))
    expect(screen.queryByTestId('domain-3')).toBeNull()
    expect(screen.getByTestId('domain-none')).toBeTruthy()
    cleanup(); useDomainPick.setState({ byCard: {}, filter: null })
    setup(profiles[2]!)
    fireEvent.click(screen.getByTestId('domains-btn'))
    expect(screen.getByTestId('domain-3')).toBeTruthy()
  })

  it('Independent profile: All Domains shows all its cards; a domain shows only the cards of that domain', () => {
    const two = [card('c1', 'indie'), card('c2', 'indie')]
    useDomainPick.setState({ byCard: { c1: 3 }, filter: null })
    setup(profiles[2]!, { allProjects: two })
    openCards()
    expect(screen.getByText(/card-c1/)).toBeTruthy(); expect(screen.getByText(/card-c2/)).toBeTruthy()
    openCards()
    fireEvent.click(screen.getByTestId('domains-btn'))
    fireEvent.click(screen.getByTestId('domain-3'))
    openCards()
    expect(screen.getByText(/card-c1/)).toBeTruthy()
    expect(screen.queryByText(/card-c2/)).toBeNull()
    openCards()
    fireEvent.click(screen.getByTestId('domains-btn')); fireEvent.click(screen.getByTestId('domain-none'))
    openCards()
    expect(screen.getByText(/card-c2/)).toBeTruthy()
  })
})
