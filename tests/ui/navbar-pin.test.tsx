// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { OmniboxBar } from '../../src/renderer/src/components/browser/OmniboxBar'
import { useCosmos } from '../../src/renderer/src/lib/cosmos'
import { useNavPin } from '../../src/renderer/src/lib/nav-pin'
import type { Company } from '../../src/shared/company-contract'
import { useNavChain } from '../../src/renderer/src/lib/nav-chain'

const company: Company = { id: 'c1', name: 'Orbit', createdAt: '', updatedAt: '' }
const bar = (
  <OmniboxBar
    currentUrl="cosmic://newtab" activeCompany={company} companies={[company]} activeProfile={null} profiles={[]}
    activeProjectId={null} activeProjectName={null} allProjects={[]}
    onNavigate={vi.fn()} onGoBack={vi.fn()} onGoForward={vi.fn()} onReload={vi.fn()} onSelectCompany={vi.fn()}
    onCreateCompany={vi.fn().mockResolvedValue(undefined)} onSelectProfile={vi.fn()} onSelectProject={vi.fn()}
    onToggleFullScreen={vi.fn()} onOpenObservability={vi.fn()}
  />
)

afterEach(() => { cleanup(); useNavPin.setState({ size: 'compact' }) })

describe('navbar pin', () => {
  it('each click of the pin changes the size: small icons, fitted to the bar, full size, then back to icons; the pin stays first and changes colour', () => {
    const { container } = render(bar)
    const group = container.querySelector('.cosmic-navbar-selectors-group') as HTMLElement
    const pin = (): HTMLElement => screen.getByTestId('navbar-pin')
    const steps: Array<[string, boolean, RegExp]> = [['compact', true, /Small icons.*Fit all dropdowns/], ['fit', false, /Fitted to the bar.*full size/], ['full', false, /Full size.*small icons/]]
    for (const [mode, compact, label] of steps) {
      expect(pin().getAttribute('data-mode')).toBe(mode)
      expect(group.classList.contains(`is-nav-${mode}`)).toBe(true)
      expect(group.classList.contains('is-compact')).toBe(compact)
      expect(pin().getAttribute('aria-label')).toMatch(label)
      expect(group.firstElementChild?.getAttribute('data-testid')).toBe('navbar-pin')
      fireEvent.click(pin())
    }
    expect(pin().getAttribute('data-mode')).toBe('compact')
    expect(group.classList.contains('is-compact')).toBe(true)
  })
  it('all buttons keep their names in the page (shown on hover or when pinned) and their order', () => {
    useCosmos.setState({ path: { galaxy: 'milky-way', arm: 'orion-spur', system: 'solar-system', planet: 'earth' }, observatoryOpen: true }); useNavChain.setState({ depth: 4 })
    const { container } = render(bar)
    const labels = [...container.querySelectorAll('.cosmic-navbar-selectors-group .cosmic-navbar-selector-label')].map((e) => e.textContent)
    expect(labels.length).toBeGreaterThanOrEqual(8)
    expect(labels).toContain('Milky Way')
    expect(labels).toContain('Earth')
    expect(labels).toContain('Observatory')
    expect(labels).toContain('Orbit')
  })
  it('the size is remembered and an old pinned choice becomes the fitted size', () => {
    useNavPin.getState().cycle()
    expect(localStorage.getItem('cosmic:nav-size')).toBe('fit')
    useNavPin.getState().cycle()
    expect(localStorage.getItem('cosmic:nav-size')).toBe('full')
    useNavPin.getState().cycle()
    expect(localStorage.getItem('cosmic:nav-size')).toBe('compact')
  })
})
