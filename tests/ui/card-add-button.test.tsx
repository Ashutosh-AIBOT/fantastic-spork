// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OmniboxBar } from '../../src/renderer/src/components/browser/OmniboxBar'
import { useCreateCardUi } from '../../src/renderer/src/lib/create-card-ui'
import { useNavMode } from '../../src/renderer/src/lib/nav-mode'
import type { DashboardProject } from '../../src/shared/dashboard-contract'

const company = { id: 'c1', name: 'Orbit Tech', createdAt: '', updatedAt: '' }
const profile = { id: 'p1', displayName: 'Priya', customName: 'Priya', avatarColor: '#fff', createdAt: '', googleAuthStatus: 'not-signed-in', muted: false, accountScope: 'individual', apps: {} } as never
const card = (n: number): DashboardProject => ({ id: `proj-${n}`, name: `Card ${n}`, clientName: 'Acme', profileId: 'p1', teamId: `t${n}`, appId: 'slack', tokenSource: 'oauth', monitors: [], cardType: 'freelance', createdAt: '' }) as unknown as DashboardProject
const props = (cards: DashboardProject[]) => ({
  currentUrl: 'cosmic://newtab', activeCompany: company, companies: [company], activeProfile: profile, profiles: [profile], activeProjectId: '', activeProjectName: '',
  allProjects: cards, onNavigate: vi.fn(), onGoBack: vi.fn(), onGoForward: vi.fn(), onReload: vi.fn(), onSelectCompany: vi.fn(), onCreateCompany: vi.fn(),
  onSelectProfile: vi.fn(), onSelectProject: vi.fn(), onToggleFullScreen: vi.fn(), onOpenObservability: vi.fn()
})

beforeEach(() => { localStorage.clear(); useNavMode.setState({ mode: 'company' }); useCreateCardUi.setState({ type: null }) })
afterEach(cleanup)

describe('Card dropdown: the Add card button', () => {
  it('shows with no cards, below the empty message, and opens the create-card window', () => {
    render(<OmniboxBar {...props([])} />)
    fireEvent.click(screen.getByRole('button', { name: /project card selector/i }))
    expect(screen.getByText('No project cards available')).toBeTruthy()
    fireEvent.click(screen.getByTestId('card-add-btn'))
    expect(useCreateCardUi.getState().type).toBe('freelance')
    expect(screen.queryByRole('menu')).toBeNull()
  })
  it('stays the last row of the menu, in its own sticky footer, when there are many cards', () => {
    const many = Array.from({ length: 40 }, (_, i) => card(i + 1))
    render(<OmniboxBar {...props(many)} />)
    fireEvent.click(screen.getByRole('button', { name: /project card selector/i }))
    const menu = screen.getByRole('menu')
    expect(screen.getAllByRole('menuitem').length).toBeGreaterThan(40)
    const footer = menu.lastElementChild as HTMLElement
    expect(footer.className).toContain('cosmic-navbar-dropdown-footer')
    expect(footer.querySelector('[data-testid="card-add-btn"]')).toBeTruthy()
  })
})
