// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OmniboxBar } from '../../src/renderer/src/components/browser/OmniboxBar'
import { CosmosPath } from '../../src/renderer/src/components/browser/nav-mode'
import { CosmosInfoHost } from '../../src/renderer/src/components/cosmos-info'
import { useCosmos } from '../../src/renderer/src/lib/cosmos'
import { useCosmosInfo } from '../../src/renderer/src/lib/cosmos-info'
import { HOME_PATH } from '../../src/shared/cosmos'

const company = { id: 'c1', name: 'Acme', createdAt: '', updatedAt: '' }
const indiv = { id: 'p1', displayName: 'Priya', customName: 'Priya', avatarColor: '#fff', createdAt: '', googleAuthStatus: 'not-signed-in', muted: false, accountScope: 'individual', apps: {} } as never
const css = readFileSync(join(process.cwd(), 'src/renderer/src/styles/21-cosmos-info.css'), 'utf8')
const only = (name: string) => screen.getAllByRole('menuitemradio').filter((b) => !b.getAttribute('data-testid')?.startsWith('cosmos-info') && new RegExp(name).test(b.textContent ?? ''))[0]!
const choices = () => screen.getAllByRole('menuitemradio').filter((b) => !b.getAttribute('data-testid')?.startsWith('cosmos-info'))

beforeEach(() => { localStorage.clear(); useCosmos.setState({ path: HOME_PATH }); useCosmosInfo.setState({ scope: 'universe', page: null }) })
afterEach(cleanup)

describe('Galaxy dropdown › Information (the universe)', () => {
  it('has an Information section with two buttons above the galaxy list', () => {
    render(<CosmosPath />)
    fireEvent.click(screen.getByTestId('cosmos-galaxy'))
    const section = screen.getByTestId('cosmos-info-section-universe')
    expect(section.textContent).toContain('Information')
    expect(screen.getByTestId('cosmos-info-about').textContent).toContain('Cosmos · Universe · About')
    expect(screen.getByTestId('cosmos-info-health').textContent).toContain('Universe Health')
    expect(screen.getByRole('menu').firstElementChild).toBe(section)
    expect(choices()).toHaveLength(5)
  })
  it('About opens the page with the Big Bang text and the Galaxy button names it; there are no switch or close buttons on the page', () => {
    render(<><CosmosPath /><CosmosInfoHost /></>)
    fireEvent.click(screen.getByTestId('cosmos-galaxy')); fireEvent.click(screen.getByTestId('cosmos-info-about'))
    expect(screen.getByRole('dialog', { name: /Cosmos · The Universe/ })).toBeTruthy()
    expect(screen.getByRole('heading', { name: /The Big Bang/ })).toBeTruthy()
    expect(screen.getByText(/13.8 billion years ago/)).toBeTruthy()
    expect(screen.getByTestId('cosmos-galaxy').textContent).toContain('Cosmos · About')
    expect(screen.getByTestId('cosmos-galaxy').textContent).not.toContain('Milky Way')
    expect(screen.queryByTestId('info-tab-about')).toBeNull()
    expect(screen.queryByTestId('info-close')).toBeNull()
    expect(within(screen.getByTestId('info-page')).queryByRole('button', { name: /close|universe health|cosmos · about/i })).toBeNull()
  })
  it('the dropdown switches pages: the open one is ticked, not Milky Way', () => {
    render(<><CosmosPath /><CosmosInfoHost /></>)
    act(() => useCosmosInfo.getState().open('universe', 'about'))
    fireEvent.click(screen.getByTestId('cosmos-galaxy'))
    expect(screen.getByTestId('cosmos-info-about').getAttribute('aria-checked')).toBe('true')
    expect(screen.getAllByRole('menuitemradio').filter((b) => b.getAttribute('aria-checked') === 'true')).toHaveLength(1)
    fireEvent.click(screen.getByTestId('cosmos-info-health'))
    expect(screen.getByTestId('info-health')).toBeTruthy()
    expect(screen.getByTestId('cosmos-galaxy').textContent).toContain('Universe Health')
  })
  it('picking a galaxy, or Escape, closes the page and brings the next dropdowns back', () => {
    render(<><CosmosPath /><CosmosInfoHost /></>)
    act(() => useCosmosInfo.getState().open('universe', 'health'))
    fireEvent.click(screen.getByTestId('cosmos-galaxy')); fireEvent.click(only('Milky Way'))
    expect(screen.queryByTestId('info-page')).toBeNull()
    expect(screen.getByTestId('cosmos-galaxy').textContent).toContain('Milky Way')
    expect(screen.getByTestId('cosmos-spiral-arm')).toBeTruthy()
    act(() => useCosmosInfo.getState().open('universe', 'about'))
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByTestId('info-page')).toBeNull()
  })
})

describe('Spiral Arm dropdown › Information (the Milky Way)', () => {
  it('has the same Information section, with Milky Way About and Milky Way Health, above the six arms', () => {
    render(<CosmosPath />)
    fireEvent.click(screen.getByTestId('cosmos-spiral-arm'))
    const section = screen.getByTestId('cosmos-info-section-milky-way')
    expect(section.textContent).toContain('Information')
    expect(screen.getByTestId('cosmos-info-galaxy-about').textContent).toContain('Milky Way · About')
    expect(screen.getByTestId('cosmos-info-galaxy-health').textContent).toContain('Milky Way Health')
    expect(screen.getByRole('menu').firstElementChild).toBe(section)
    expect(choices()).toHaveLength(6)
  })
  it('About Milky Way opens a page about our galaxy; the Spiral Arm button names it and the Galaxy button stays', () => {
    render(<><CosmosPath /><CosmosInfoHost /></>)
    fireEvent.click(screen.getByTestId('cosmos-spiral-arm')); fireEvent.click(screen.getByTestId('cosmos-info-galaxy-about'))
    expect(screen.getByRole('dialog', { name: /Milky Way · Our Galaxy/ })).toBeTruthy()
    expect(screen.getByText(/Sagittarius A\*/, { selector: 'p' })).toBeTruthy()
    expect(screen.getByText('Orion Spur (Orion Arm)', { selector: 'b' })).toBeTruthy()
    expect(screen.getByTestId('cosmos-spiral-arm').textContent).toContain('Milky Way · About')
    expect(screen.getByTestId('cosmos-galaxy').textContent).toContain('Milky Way')
    expect(screen.queryByTestId('info-close')).toBeNull()
    fireEvent.click(screen.getByTestId('cosmos-spiral-arm'))
    expect(screen.getByTestId('cosmos-info-galaxy-about').getAttribute('aria-checked')).toBe('true')
    fireEvent.click(screen.getByTestId('cosmos-info-galaxy-health'))
    expect(screen.getByRole('dialog', { name: /Milky Way Health/ })).toBeTruthy()
    expect(screen.getByTestId('info-status').textContent).toContain('Healthy')
    expect(screen.getByTestId('cosmos-spiral-arm').textContent).toContain('Milky Way Health')
  })
  it('picking an arm closes the page and the arm shows again', () => {
    render(<><CosmosPath /><CosmosInfoHost /></>)
    act(() => useCosmosInfo.getState().open('milky-way', 'health'))
    fireEvent.click(screen.getByTestId('cosmos-spiral-arm')); fireEvent.click(only('Perseus'))
    expect(screen.queryByTestId('info-page')).toBeNull()
    expect(screen.getByTestId('cosmos-spiral-arm').textContent).toContain('Perseus')
  })
})

describe('The pages and the top bar', () => {
  it('have a section list, key numbers, a composition bar, a status and ending tags', () => {
    render(<CosmosInfoHost />)
    act(() => useCosmosInfo.getState().open('universe', 'about'))
    expect(screen.getByTestId('info-toc').querySelectorAll('button')).toHaveLength(5)
    expect(screen.getByLabelText('Key numbers').textContent).toContain('13.8 billion')
    expect(screen.getByTestId('info-composition').getAttribute('aria-label')).toBe('Ordinary matter 5%, Dark matter 27%, Dark energy 68%')
    act(() => useCosmosInfo.getState().open('universe', 'health'))
    expect(screen.getByTestId('info-toc').querySelectorAll('button')).toHaveLength(4)
    expect(screen.getByTestId('info-status').textContent).toContain('Stable')
    expect(screen.getByText('Most likely')).toBeTruthy()
    expect(screen.getByTestId('info-closing').textContent).toMatch(/500 years/)
  })
  it('keep the dropdowns up to the one that opened a page, hide the ones after it and the card tabs, and bring them back after', () => {
    const { container } = render(<><OmniboxBar currentUrl="cosmic://newtab" activeCompany={company as never} companies={[company] as never} activeProfile={indiv} profiles={[indiv]} activeProjectId="" activeProjectName="" allProjects={[]}
      onNavigate={vi.fn()} onGoBack={vi.fn()} onGoForward={vi.fn()} onReload={vi.fn()} onSelectCompany={vi.fn()} onCreateCompany={vi.fn()} onSelectProfile={vi.fn()} onSelectProject={vi.fn()} onToggleFullScreen={vi.fn()} onOpenObservability={vi.fn()} /><CosmosInfoHost /></>)
    const group = container.querySelector('.cosmic-navbar-selectors-group') as HTMLElement
    const tabs = container.querySelector('.cosmic-tabs-scroll-area') as HTMLElement
    expect(group.className).not.toContain('is-info')
    act(() => useCosmosInfo.getState().open('universe', 'about'))
    expect(group.classList.contains('is-info-1')).toBe(true)
    expect(tabs.style.display).toBe('none')
    expect(screen.getByTestId('cosmos-galaxy')).toBeTruthy()
    act(() => useCosmosInfo.getState().open('milky-way', 'about'))
    expect(group.classList.contains('is-info-2')).toBe(true)
    expect(screen.getByTestId('cosmos-spiral-arm')).toBeTruthy()
    expect(css).toMatch(/is-info-1 \.cosmic-navbar-selector-container:not\(:has\(\[data-testid="cosmos-galaxy"\]\)\)\s*\{\s*display:\s*none/)
    expect(css).toMatch(/is-info-2 [^{]*:not\(:has\(\[data-testid="cosmos-spiral-arm"\]\)\)\s*\{\s*display:\s*none/)
    act(() => useCosmosInfo.getState().close())
    expect(group.className).not.toContain('is-info')
    expect(tabs.style.display).not.toBe('none')
  })
})
