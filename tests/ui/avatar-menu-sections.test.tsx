// @vitest-environment jsdom
import type { ComponentProps } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ScopeAvatarMenu } from '../../src/renderer/src/components/browser/ScopeAvatarMenu'
import { useCosmos, useObservatory } from '../../src/renderer/src/lib/cosmos'
import { useNavMode } from '../../src/renderer/src/lib/nav-mode'
import { useCardsMode } from '../../src/renderer/src/lib/cards-mode'
import { useDomainPick } from '../../src/renderer/src/lib/domain-pick'
import { useCreateCardUi } from '../../src/renderer/src/lib/create-card-ui'
import { usePeople } from '../../src/renderer/src/lib/people'
import { HOME_PATH } from '../../src/shared/cosmos'
import { useNavChain } from '../../src/renderer/src/lib/nav-chain'

const company = { id: 'c1', name: 'Orbit Tech', createdAt: '', updatedAt: '' }
const profile = { id: 'p1', accountScope: 'individual', displayName: 'priya@x.com', customName: 'Priya', avatarColor: '#fff', createdAt: '', googleAuthStatus: 'not-signed-in', muted: false, apps: {}, customLinks: [] } as never
const cards = [{ id: 'k1', name: 'Alpha', profileId: 'p1' }, { id: 'k2', name: 'Other', profileId: 'p2' }] as never
const base = { activeCompany: company, companies: [company], activeProfile: profile, profiles: [profile], allProjects: cards, activeProjectId: 'k1', onSelectCompany: vi.fn(), onCreateCompany: vi.fn(), onSelectProfile: vi.fn(), onOpenSettings: vi.fn(), onOpenAddProfile: vi.fn(), onSelectProject: vi.fn() }

const props = base as unknown as ComponentProps<typeof ScopeAvatarMenu>

beforeEach(() => {
  useCosmos.setState({ path: HOME_PATH, observatoryOpen: true }); useNavChain.setState({ depth: 4 })
  useObservatory.setState({ view: 'people' })
  usePeople.setState({ people: [{ id: 'u1', name: 'Asha', planetId: 'earth', createdAt: '' }], activeId: 'u1', loaded: true })
})
afterEach(() => { cleanup(); useNavMode.setState({ mode: 'company' }); useCardsMode.setState({ mode: 'individual' }); useCreateCardUi.setState({ type: null }); useDomainPick.setState({ byCard: {}, filter: null }) })

describe('avatar menu', () => {
  it('the circle shows the first letter of the profile name', () => {
    render(<ScopeAvatarMenu {...props} />)
    expect(screen.getByLabelText('Profile and account menu').textContent).toBe('P')
  })
  it('shows only what is current (card, working space, cards type, profile) and no switch buttons for mode', () => {
    render(<ScopeAvatarMenu {...props} />)
    fireEvent.click(screen.getByLabelText('Profile and account menu'))
    expect(screen.getByTestId('menu-card-current').textContent).toContain('Alpha')
    expect(screen.getByTestId('menu-company-current').textContent).toContain('Orbit Tech')
    expect(screen.getByTestId('menu-cards-current').textContent).toContain('Individual Profile Cards')
    expect(screen.getByTestId('menu-current-profile').textContent).toContain('Priya')
    expect(screen.queryByTestId('menu-mode-home')).toBeNull()
    expect(screen.queryByText('Customise profile')).toBeNull()
    expect(screen.queryByText('Passwords and autofill')).toBeNull()
    expect(screen.queryByText('Working Space Observability')).toBeNull()
  })
  it('Switch Card lists the other cards of the current profile only and picks one', () => {
    const two = [...(cards as unknown as Array<{ id: string; name: string; profileId: string }>), { id: 'k3', name: 'Beta', profileId: 'p1' }]
    render(<ScopeAvatarMenu {...({ ...props, allProjects: two } as typeof props)} />)
    fireEvent.click(screen.getByLabelText('Profile and account menu'))
    fireEvent.click(screen.getByTestId('menu-switch-card'))
    expect(screen.queryByTestId('menu-card-k1')).toBeNull()
    expect(screen.queryByTestId('menu-card-k2')).toBeNull()
    fireEvent.click(screen.getByTestId('menu-card-k3'))
    expect(base.onSelectProject).toHaveBeenCalledWith('k3')
  })
  it('+ New Card opens the create-card window', () => {
    render(<ScopeAvatarMenu {...props} />)
    fireEvent.click(screen.getByLabelText('Profile and account menu'))
    fireEvent.click(screen.getByTestId('menu-new-card'))
    expect(useCreateCardUi.getState().type).toBe('freelance')
  })
  it('Switch Working Space is always there; with another working space it switches to it', () => {
    const other = { id: 'c2', name: 'Second', createdAt: '', updatedAt: '' }
    render(<ScopeAvatarMenu {...({ ...props, companies: [company, other] } as typeof props)} />)
    fireEvent.click(screen.getByLabelText('Profile and account menu'))
    fireEvent.click(screen.getByTestId('menu-switch-company'))
    fireEvent.click(screen.getByTestId('menu-company-c2'))
    expect(base.onSelectCompany).toHaveBeenCalledWith(other)
  })
  it('in Home mode the menu shows Home and only the simple items', () => {
    useNavMode.setState({ mode: 'home' })
    render(<ScopeAvatarMenu {...props} />)
    fireEvent.click(screen.getByLabelText('Profile and account menu'))
    expect(screen.getByTestId('menu-section-home')).toBeTruthy()
    expect(screen.queryByTestId('menu-section-card')).toBeNull()
    expect(screen.getByTestId('menu-mode-current').textContent).toContain('Home')
    expect(screen.getByTestId('menu-settings')).toBeTruthy()
  })
  it('Switch buttons are always shown, with a short note when there is nothing else', () => {
    render(<ScopeAvatarMenu {...props} />)
    fireEvent.click(screen.getByLabelText('Profile and account menu'))
    for (const id of ['menu-switch-company', 'menu-switch-profile', 'menu-switch-card']) expect(screen.getByTestId(id)).toBeTruthy()
    fireEvent.click(screen.getByTestId('menu-switch-company'))
    expect(screen.getByText('No other working space yet')).toBeTruthy()
  })
  it('Switch Profile lists the working space profiles and picking a Global profile makes the profile itself the card', () => {
    const glob = { id: 'g1', companyId: undefined, displayName: 'Global One', avatarColor: '#fff', createdAt: '', googleAuthStatus: 'not-signed-in', muted: false, accountScope: 'global', apps: {}, customLinks: [] }
    const withGlobal = { ...props, profiles: [profile, glob], allProjects: [...(cards as unknown as unknown[]), { id: 'k9', name: 'Global card', profileId: 'g1' }] } as unknown as typeof props
    const onSelectProfile = vi.fn(); const onSelectProject = vi.fn()
    render(<ScopeAvatarMenu {...({ ...withGlobal, onSelectProfile, onSelectProject } as typeof props)} />)
    fireEvent.click(screen.getByLabelText('Profile and account menu'))
    fireEvent.click(screen.getByTestId('menu-switch-profile'))
    fireEvent.click(screen.getByTestId('menu-profile-g1'))
    expect(onSelectProfile).toHaveBeenCalledWith(glob)
    expect(onSelectProject).not.toHaveBeenCalled()
  })
  it('Domain section (after Profile) shows the current domain and switches it', () => {
    useDomainPick.setState({ byCard: {}, filter: null })
    render(<ScopeAvatarMenu {...props} />)
    fireEvent.click(screen.getByLabelText('Profile and account menu'))
    expect(screen.getByTestId('menu-domain-current').textContent).toContain('All Domains')
    const sections = [...document.querySelectorAll('[data-testid^="menu-section-"]')].map((e) => e.getAttribute('data-testid'))
    expect(sections.indexOf('menu-section-domain')).toBe(sections.indexOf('menu-section-profile') + 1)
    fireEvent.click(screen.getByTestId('menu-switch-domain'))
    fireEvent.click(screen.getByTestId('menu-domain-3'))
    expect(useDomainPick.getState().filter).toBe(3)
    expect(screen.getByTestId('menu-domain-current').textContent).toContain('Physics')
  })
  it('for a Global profile the domain is fixed to All Domains with no switch', () => {
    const glob = { ...(profile as object), id: 'g1', accountScope: 'global' } as never
    useDomainPick.setState({ byCard: {}, filter: 3 })
    render(<ScopeAvatarMenu {...({ ...props, activeProfile: glob } as typeof props)} />)
    fireEvent.click(screen.getByLabelText('Profile and account menu'))
    expect(screen.getByTestId('menu-domain-current').textContent).toContain('All Domains')
    expect(screen.queryByTestId('menu-switch-domain')).toBeNull()
  })
})

