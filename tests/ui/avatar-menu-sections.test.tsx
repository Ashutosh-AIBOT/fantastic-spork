// @vitest-environment jsdom
import type { ComponentProps } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ScopeAvatarMenu } from '../../src/renderer/src/components/browser/ScopeAvatarMenu'
import { useNavMode } from '../../src/renderer/src/lib/nav-mode'
import { useCardsMode } from '../../src/renderer/src/lib/cards-mode'
import { useCreateCardUi } from '../../src/renderer/src/lib/create-card-ui'

const company = { id: 'c1', name: 'Orbit Tech', createdAt: '', updatedAt: '' }
const profile = { id: 'p1', displayName: 'priya@x.com', customName: 'Priya', avatarColor: '#fff', createdAt: '', googleAuthStatus: 'not-signed-in', muted: false, apps: {}, customLinks: [] } as never
const cards = [{ id: 'k1', name: 'Alpha', profileId: 'p1' }, { id: 'k2', name: 'Other', profileId: 'p2' }] as never
const base = { activeCompany: company, companies: [company], activeProfile: profile, profiles: [profile], allProjects: cards, activeProjectId: 'k1', onSelectCompany: vi.fn(), onCreateCompany: vi.fn(), onSelectProfile: vi.fn(), onOpenSettings: vi.fn(), onOpenAddProfile: vi.fn(), onSelectProject: vi.fn() }

const props = base as unknown as ComponentProps<typeof ScopeAvatarMenu>

afterEach(() => { cleanup(); useNavMode.setState({ mode: 'company' }); useCardsMode.setState({ mode: 'individual' }); useCreateCardUi.setState({ type: null }) })

describe('avatar menu', () => {
  it('the circle shows the first letter of the profile name', () => {
    render(<ScopeAvatarMenu {...props} />)
    expect(screen.getByLabelText('Profile and account menu').textContent).toBe('P')
  })
  it('lists only the cards of the current profile, with the current one checked, and lets you pick one', () => {
    render(<ScopeAvatarMenu {...props} />)
    fireEvent.click(screen.getByLabelText('Profile and account menu'))
    expect(screen.getByTestId('menu-card-k1').textContent).toContain('✓')
    expect(screen.queryByTestId('menu-card-k2')).toBeNull()
    fireEvent.click(screen.getByTestId('menu-card-k1'))
    expect(base.onSelectProject).toHaveBeenCalledWith('k1')
  })
  it('a new-card type button opens the create-card window with that type', () => {
    render(<ScopeAvatarMenu {...props} />)
    fireEvent.click(screen.getByLabelText('Profile and account menu'))
    fireEvent.click(screen.getByTestId('menu-new-card'))
    fireEvent.click(screen.getByTestId('menu-new-blog_writing'))
    expect(useCreateCardUi.getState().type).toBe('blog_writing')
  })
  it('cards type choice switches Individual / Hub', () => {
    render(<ScopeAvatarMenu {...props} />)
    fireEvent.click(screen.getByLabelText('Profile and account menu'))
    fireEvent.click(screen.getByTestId('menu-cards-hub'))
    expect(useCardsMode.getState().mode).toBe('hub')
  })
  it('in Home mode the menu shows Home and only the simple items', () => {
    useNavMode.setState({ mode: 'home' })
    render(<ScopeAvatarMenu {...props} />)
    fireEvent.click(screen.getByLabelText('Profile and account menu'))
    expect(screen.getByTestId('menu-section-home')).toBeTruthy()
    expect(screen.queryByTestId('menu-section-card')).toBeNull()
    expect(screen.getByTestId('menu-settings')).toBeTruthy()
  })
})
