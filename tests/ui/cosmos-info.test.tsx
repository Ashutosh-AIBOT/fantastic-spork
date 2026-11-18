// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OmniboxBar } from '../../src/renderer/src/components/browser/OmniboxBar'
import { CosmosPath } from '../../src/renderer/src/components/browser/nav-mode'
import { CosmosInfoHost } from '../../src/renderer/src/components/cosmos-info'
import { useCosmos } from '../../src/renderer/src/lib/cosmos'
import { useCosmosInfo } from '../../src/renderer/src/lib/cosmos-info'
import { HOME_PATH } from '../../src/shared/cosmos'

const company = { id: 'c1', name: 'Acme', createdAt: '', updatedAt: '' }
const indiv = { id: 'p1', displayName: 'Priya', customName: 'Priya', avatarColor: '#fff', createdAt: '', googleAuthStatus: 'not-signed-in', muted: false, accountScope: 'individual', apps: {} } as never

beforeEach(() => { localStorage.clear(); useCosmos.setState({ path: HOME_PATH }); useCosmosInfo.setState({ page: null }) })
afterEach(cleanup)

describe('Galaxy dropdown › Information', () => {
  it('has an Information section with two buttons above the galaxy list', () => {
    render(<CosmosPath />)
    fireEvent.click(screen.getByTestId('cosmos-galaxy'))
    const menu = screen.getByRole('menu')
    const section = screen.getByTestId('cosmos-info-section')
    expect(section.textContent).toContain('Information')
    expect(screen.getByTestId('cosmos-info-about').textContent).toContain('About')
    expect(screen.getByTestId('cosmos-info-health').textContent).toContain('Universe Health')
    expect(menu.firstElementChild).toBe(section)
    expect(screen.getAllByRole('menuitemradio')).toHaveLength(5)
  })
  it('About opens the full-screen page with the Big Bang text; the dropdown closes', () => {
    render(<><CosmosPath /><CosmosInfoHost /></>)
    fireEvent.click(screen.getByTestId('cosmos-galaxy')); fireEvent.click(screen.getByTestId('cosmos-info-about'))
    expect(screen.getByRole('dialog', { name: /Cosmos · The Universe/ })).toBeTruthy()
    expect(screen.getByText(/The Big Bang/)).toBeTruthy()
    expect(screen.getByText(/13.8 billion years ago/)).toBeTruthy()
    expect(screen.getByText('Andromeda (M31)')).toBeTruthy()
    expect(screen.queryByRole('menu')).toBeNull()
  })
  it('Health opens the health page; the tabs switch pages; Escape and Close return', () => {
    render(<><CosmosPath /><CosmosInfoHost /></>)
    fireEvent.click(screen.getByTestId('cosmos-galaxy')); fireEvent.click(screen.getByTestId('cosmos-info-health'))
    expect(screen.getByTestId('info-health')).toBeTruthy()
    expect(screen.getByTestId('info-diagnosis').textContent).toMatch(/Stable/)
    expect(screen.getByTestId('info-closing').textContent).toMatch(/500 years/)
    fireEvent.click(screen.getByTestId('info-tab-about'))
    expect(screen.getByTestId('info-about')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByTestId('info-page')).toBeNull()
    act(() => useCosmosInfo.getState().open('health'))
    fireEvent.click(screen.getByTestId('info-close'))
    expect(screen.queryByTestId('info-page')).toBeNull()
  })
  it('hides the top bar dropdowns while a Universe page is open and shows them again after', () => {
    const { container } = render(<><OmniboxBar currentUrl="cosmic://newtab" activeCompany={company as never} companies={[company] as never} activeProfile={indiv} profiles={[indiv]} activeProjectId="" activeProjectName="" allProjects={[]}
      onNavigate={vi.fn()} onGoBack={vi.fn()} onGoForward={vi.fn()} onReload={vi.fn()} onSelectCompany={vi.fn()} onCreateCompany={vi.fn()} onSelectProfile={vi.fn()} onSelectProject={vi.fn()} onToggleFullScreen={vi.fn()} onOpenObservability={vi.fn()} /><CosmosInfoHost /></>)
    const group = container.querySelector('.cosmic-navbar-selectors-group') as HTMLElement
    expect(group.classList.contains('is-info')).toBe(false)
    act(() => useCosmosInfo.getState().open('about'))
    expect(group.classList.contains('is-info')).toBe(true)
    act(() => useCosmosInfo.getState().close())
    expect(group.classList.contains('is-info')).toBe(false)
  })
})
