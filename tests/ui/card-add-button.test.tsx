// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OmniboxBar } from '../../src/renderer/src/components/browser/OmniboxBar'
import { useCreateCardUi } from '../../src/renderer/src/lib/create-card-ui'
import { useNavMode } from '../../src/renderer/src/lib/nav-mode'
import { CreateCardModal } from '../../src/renderer/src/components/cards/CreateCardModal'
import { CARD_TYPES } from '../../src/shared/card-types'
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

describe('Working space and profile dropdowns: the New buttons', () => {
  it('New Working Space is the last row of the working space dropdown and creates by name', async () => {
    const onCreateCompany = vi.fn().mockResolvedValue(undefined)
    render(<OmniboxBar {...props([])} onCreateCompany={onCreateCompany} />)
    fireEvent.click(screen.getByTestId('company-btn'))
    expect((screen.getByRole('menu').lastElementChild as HTMLElement).className).toContain('cosmic-navbar-dropdown-footer')
    fireEvent.click(screen.getByTestId('company-add-btn'))
    fireEvent.change(screen.getByLabelText('Working space name'), { target: { value: 'Beta Co' } })
    await act(async () => { fireEvent.click(screen.getByTestId('new-workspace-submit')) })
    expect(onCreateCompany).toHaveBeenCalledWith('Beta Co')
    expect(screen.queryByTestId('new-workspace-form')).toBeNull()
  })
  it('New Profile is the last row of the profile dropdown and opens the add-profile window', () => {
    const onOpenAddProfile = vi.fn()
    render(<OmniboxBar {...props([])} onOpenAddProfile={onOpenAddProfile} />)
    fireEvent.click(screen.getByRole('button', { name: /profile selector/i }))
    expect((screen.getByRole('menu').lastElementChild as HTMLElement).className).toContain('cosmic-navbar-dropdown-footer')
    fireEvent.click(screen.getByTestId('profile-add-btn'))
    expect(onOpenAddProfile).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).toBeNull()
  })
})

describe('Create card window: only built card types can be created', () => {
  it('Freelancing Project is selectable; every other type says Coming soon and is disabled', () => {
    render(<CreateCardModal isOpen profileId="p1" onClose={vi.fn()} />)
    const ready = CARD_TYPES.filter((t) => t.ready).map((t) => t.id)
    expect(ready).toEqual(['freelance'])
    for (const t of CARD_TYPES) {
      const radio = screen.getByTestId(`card-type-${t.id}`).querySelector('input') as HTMLInputElement
      expect(radio.disabled, t.id).toBe(!t.ready)
    }
    expect(screen.getAllByText('Coming soon')).toHaveLength(CARD_TYPES.length - 1)
    expect((screen.getByTestId('card-type-freelance').querySelector('input') as HTMLInputElement).checked).toBe(true)
  })
  it('a type that is not built can not be the starting choice, and the buttons sit in a fixed footer outside the scrolling list', () => {
    render(<CreateCardModal isOpen profileId="p1" onClose={vi.fn()} initialType="blog_writing" />)
    expect((screen.getByTestId('card-type-freelance').querySelector('input') as HTMLInputElement).checked).toBe(true)
    const body = screen.getByTestId('create-card-body')
    expect(body.style.overflowY).toBe('auto')
    expect(body.contains(screen.getByTestId('create-card-actions'))).toBe(false)
    expect(screen.getByTestId('create-card-window').style.width).toContain('1360px')
    expect(screen.getByText('Create Card')).toBeTruthy()
  })
  it('the card name sits above the scrolling list, Create Card is disabled with a hint until a name is typed, then it creates the card', async () => {
    const upsert = vi.fn().mockResolvedValue({ projects: [] })
    ;(window as unknown as { api: unknown }).api = { dashboard: { upsertProject: upsert } }
    const onClose = vi.fn()
    render(<CreateCardModal isOpen profileId="p1" onClose={onClose} />)
    const name = screen.getByLabelText('CARD NAME') as HTMLInputElement
    expect(screen.getByTestId('create-card-body').contains(name)).toBe(false)
    const create = screen.getByText('Create Card') as HTMLButtonElement
    expect(create.disabled).toBe(true)
    expect(screen.getByTestId('create-card-hint').textContent).toMatch(/Type a card name/)
    fireEvent.change(name, { target: { value: 'Acme Redesign' } })
    expect(create.disabled).toBe(false)
    expect(screen.queryByTestId('create-card-hint')).toBeNull()
    await act(async () => { fireEvent.click(create) })
    expect(upsert).toHaveBeenCalledWith({ project: expect.objectContaining({ name: 'Acme Redesign', cardType: 'freelance', profileId: 'p1' }) })
    expect(onClose).toHaveBeenCalled()
  })
})
