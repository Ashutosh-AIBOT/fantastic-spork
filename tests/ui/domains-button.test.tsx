// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { DomainInfo, DomainsButton } from '../../src/renderer/src/components/browser/nav-mode'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'
import { useDomainPick } from '../../src/renderer/src/lib/domain-pick'

afterEach(() => { cleanup(); useDomainPick.setState({ byCard: {}, current: null }); useDashboardStore.setState({ cosmicSelectedCardId: null }) })

describe('Domains dropdown', () => {
  it('lists the 101 domains with a search box and picks one for the current card', () => {
    useDashboardStore.setState({ cosmicSelectedCardId: 'k1' })
    render(<><DomainsButton /><DomainInfo /></>)
    expect(screen.getByTestId('domains-btn').textContent).toContain('Domains')
    fireEvent.click(screen.getByTestId('domains-btn'))
    expect(document.querySelectorAll('[data-testid^="domain-"][data-testid$="0"], [data-testid^="domain-"]').length).toBeGreaterThan(100)
    fireEvent.click(screen.getByTestId('domain-3'))
    expect(screen.getByTestId('domains-btn').textContent).toContain('Physics')
    expect(screen.getByTestId('domain-info').textContent).toContain('Physics')
    expect(useDomainPick.getState().byCard.k1).toBe(3)
  })
  it('search narrows the list, and each card keeps its own domain', () => {
    useDashboardStore.setState({ cosmicSelectedCardId: 'k1' })
    render(<DomainsButton />)
    fireEvent.click(screen.getByTestId('domains-btn'))
    fireEvent.change(screen.getByTestId('domains-search'), { target: { value: 'physics' } })
    expect(screen.getByTestId('domain-3')).toBeTruthy()
    expect(screen.queryByTestId('domain-1')).toBeNull()
    fireEvent.click(screen.getByTestId('domain-3'))
    useDashboardStore.setState({ cosmicSelectedCardId: 'k2' })
    cleanup(); render(<DomainsButton />)
    expect(screen.getByTestId('domains-btn').textContent).toContain('Domains')
  })
  it('the info box says when no domain is chosen, and choosing none clears it', () => {
    useDashboardStore.setState({ cosmicSelectedCardId: 'k1' })
    useDomainPick.setState({ byCard: { k1: 5 }, current: null })
    render(<><DomainsButton /><DomainInfo /></>)
    fireEvent.click(screen.getByTestId('domains-btn'))
    fireEvent.click(screen.getByTestId('domain-none'))
    expect(screen.getByTestId('domain-info').textContent).toContain('No domain chosen')
  })
})
