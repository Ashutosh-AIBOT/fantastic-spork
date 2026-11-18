// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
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
    expect(screen.getAllByRole('menuitemradio').filter((b) => !b.getAttribute('data-testid')?.startsWith('cosmos-info'))).toHaveLength(5)
  })
  it('About opens the full-screen page with the Big Bang text; the dropdown closes', () => {
    render(<><CosmosPath /><CosmosInfoHost /></>)
    fireEvent.click(screen.getByTestId('cosmos-galaxy')); fireEvent.click(screen.getByTestId('cosmos-info-about'))
    expect(screen.getByRole('dialog', { name: /Cosmos · The Universe/ })).toBeTruthy()
    expect(screen.getByRole('heading', { name: /The Big Bang/ })).toBeTruthy()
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
  it('picking a galaxy while a page is open closes the page and returns to the app, with the next dropdowns back', () => {
    render(<><CosmosPath /><CosmosInfoHost /></>)
    act(() => useCosmosInfo.getState().open('about'))
    expect(screen.getByTestId('info-page')).toBeTruthy()
    fireEvent.click(screen.getByTestId('cosmos-galaxy'))
    fireEvent.click(screen.getAllByRole('menuitemradio').find((b) => /Milky Way/.test(b.textContent ?? ''))!)
    expect(screen.queryByTestId('info-page')).toBeNull()
    expect(useCosmos.getState().path.galaxy).toBe('milky-way')
    expect(screen.getByTestId('cosmos-spiral-arm')).toBeTruthy()
  })
  it('while a page is open the Galaxy button names that page and the page item is ticked, not Milky Way; picking Milky Way brings the galaxy back', () => {
    render(<><CosmosPath /><CosmosInfoHost /></>)
    expect(screen.getByTestId('cosmos-galaxy').textContent).toContain('Milky Way')
    fireEvent.click(screen.getByTestId('cosmos-galaxy')); fireEvent.click(screen.getByTestId('cosmos-info-about'))
    expect(screen.getByTestId('cosmos-galaxy').textContent).toContain('Cosmos · About')
    expect(screen.getByTestId('cosmos-galaxy').textContent).not.toContain('Milky Way')
    fireEvent.click(screen.getByTestId('cosmos-galaxy'))
    expect(screen.getByTestId('cosmos-info-about').getAttribute('aria-checked')).toBe('true')
    expect(screen.getByTestId('cosmos-info-about').textContent).toContain('✓')
    expect(screen.getByTestId('cosmos-info-health').getAttribute('aria-checked')).toBe('false')
    expect(screen.getAllByRole('menuitemradio').filter((b) => b.getAttribute('aria-checked') === 'true')).toHaveLength(1)
    fireEvent.click(screen.getByTestId('cosmos-info-health'))
    expect(screen.getByTestId('cosmos-galaxy').textContent).toContain('Universe Health')
    fireEvent.click(screen.getByTestId('cosmos-galaxy'))
    fireEvent.click(screen.getAllByRole('menuitemradio').find((b) => /Milky Way/.test(b.textContent ?? ''))!)
    expect(screen.getByTestId('cosmos-galaxy').textContent).toContain('Milky Way')
    expect(screen.queryByTestId('info-page')).toBeNull()
    expect(screen.getByTestId('cosmos-spiral-arm')).toBeTruthy()
  })
  it('the pages have a section list that jumps to each section, key numbers, a composition bar, a status and ending tags', () => {
    render(<CosmosInfoHost />)
    act(() => useCosmosInfo.getState().open('about'))
    expect(screen.getByTestId('info-toc').querySelectorAll('button')).toHaveLength(5)
    expect(screen.getByLabelText('Key numbers').textContent).toContain('13.8 billion')
    expect(screen.getByTestId('info-composition').getAttribute('aria-label')).toBe('Ordinary matter 5%, Dark matter 27%, Dark energy 68%')
    act(() => useCosmosInfo.getState().open('health'))
    expect(screen.getByTestId('info-toc').querySelectorAll('button')).toHaveLength(4)
    expect(screen.getByTestId('info-status').textContent).toContain('Stable')
    expect(screen.getByText('Most likely')).toBeTruthy()
    expect(screen.getByText('Speculative')).toBeTruthy()
  })
  it('keeps the Galaxy dropdown and the pin while a Universe page is open, hides only the dropdowns after it and the card tabs, and brings them back after', () => {
    const { container } = render(<><OmniboxBar currentUrl="cosmic://newtab" activeCompany={company as never} companies={[company] as never} activeProfile={indiv} profiles={[indiv]} activeProjectId="" activeProjectName="" allProjects={[]}
      onNavigate={vi.fn()} onGoBack={vi.fn()} onGoForward={vi.fn()} onReload={vi.fn()} onSelectCompany={vi.fn()} onCreateCompany={vi.fn()} onSelectProfile={vi.fn()} onSelectProject={vi.fn()} onToggleFullScreen={vi.fn()} onOpenObservability={vi.fn()} /><CosmosInfoHost /></>)
    const group = container.querySelector('.cosmic-navbar-selectors-group') as HTMLElement
    const tabs = container.querySelector('.cosmic-tabs-scroll-area') as HTMLElement
    expect(group.classList.contains('is-info')).toBe(false)
    expect(tabs.style.display).not.toBe('none')
    act(() => useCosmosInfo.getState().open('about'))
    expect(group.classList.contains('is-info')).toBe(true)
    expect(tabs.style.display).toBe('none')
    expect(screen.getByTestId('cosmos-galaxy')).toBeTruthy()
    // the css keeps only the container that holds the Galaxy dropdown
    const css = readFileSync(join(process.cwd(), 'src/renderer/src/styles/21-cosmos-info.css'), 'utf8')
    expect(css).toMatch(/is-info \.cosmic-navbar-selector-container:not\(:has\(\[data-testid="cosmos-galaxy"\]\)\)\s*\{\s*display:\s*none/)
    act(() => useCosmosInfo.getState().close())
    expect(group.classList.contains('is-info')).toBe(false)
    expect(tabs.style.display).not.toBe('none')
  })
})
