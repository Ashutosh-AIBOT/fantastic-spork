// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { OmniboxBar } from '../../src/renderer/src/components/browser/OmniboxBar'
import { useNavPin } from '../../src/renderer/src/lib/nav-pin'
import type { Company } from '../../src/shared/company-contract'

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

afterEach(() => { cleanup(); useNavPin.setState({ pinned: false }) })

describe('navbar pin', () => {
  it('the six buttons are compact until pinned, and the pin button stays first', () => {
    const { container } = render(bar)
    const group = container.querySelector('.cosmic-navbar-selectors-group') as HTMLElement
    expect(group.classList.contains('is-compact')).toBe(true)
    expect(group.firstElementChild?.getAttribute('data-testid')).toBe('navbar-pin')
    expect(screen.getByTestId('navbar-pin').getAttribute('aria-label')).toBe('Pin navbar buttons open')
    fireEvent.click(screen.getByTestId('navbar-pin'))
    expect(group.classList.contains('is-compact')).toBe(false)
    expect(group.firstElementChild?.getAttribute('data-testid')).toBe('navbar-pin')
    expect(screen.getByTestId('navbar-pin').getAttribute('aria-label')).toBe('Unpin navbar buttons')
    fireEvent.click(screen.getByTestId('navbar-pin'))
    expect(group.classList.contains('is-compact')).toBe(true)
  })
  it('all buttons keep their names in the page (shown on hover or when pinned) and their order', () => {
    const { container } = render(bar)
    const labels = [...container.querySelectorAll('.cosmic-navbar-selectors-group .cosmic-navbar-selector-label')].map((e) => e.textContent)
    expect(labels).toEqual(['Milky Way', 'Orion Spur (Orion Arm)', 'Solar System', 'Earth', 'Planet People', 'Test Person', 'Working Space', 'Orbit', 'Individual Profile Cards', 'All Profiles', 'All Domains', 'Select Card'])
  })
  it('the choice is remembered', () => {
    useNavPin.getState().toggle()
    expect(localStorage.getItem('cosmic:nav-pinned')).toBe('1')
    useNavPin.getState().toggle()
    expect(localStorage.getItem('cosmic:nav-pinned')).toBe('0')
  })
})
