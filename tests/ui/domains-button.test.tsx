// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { DomainInfo, DomainsButton } from '../../src/renderer/src/components/browser/nav-mode'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'
import { useDomainPick } from '../../src/renderer/src/lib/domain-pick'

afterEach(() => { cleanup(); useDomainPick.setState({ byCard: {}, filter: null }); useDashboardStore.setState({ cosmicSelectedCardId: null }) })

describe('Domains dropdown (a filter for the card list)', () => {
  it('starts on All Domains, lists the 101 domains and filters by one', () => {
    render(<DomainsButton />)
    expect(screen.getByTestId('domains-btn').textContent).toContain('All Domains')
    fireEvent.click(screen.getByTestId('domains-btn'))
    expect(document.querySelectorAll('[data-testid^="domain-"]').length).toBeGreaterThan(100)
    fireEvent.click(screen.getByTestId('domain-3'))
    expect(screen.getByTestId('domains-btn').textContent).toContain('Physics')
    expect(useDomainPick.getState().filter).toBe(3)
    fireEvent.click(screen.getByTestId('domains-btn')); fireEvent.click(screen.getByTestId('domain-none'))
    expect(useDomainPick.getState().filter).toBeNull()
  })
  it('search narrows the list', () => {
    render(<DomainsButton />)
    fireEvent.click(screen.getByTestId('domains-btn'))
    fireEvent.change(screen.getByTestId('domains-search'), { target: { value: 'physics' } })
    expect(screen.getByTestId('domain-3')).toBeTruthy()
    expect(screen.queryByTestId('domain-1')).toBeNull()
  })
  it('the sidebar info shows the card domain and lets you assign one', () => {
    useDashboardStore.setState({ cosmicSelectedCardId: 'k1' })
    render(<DomainInfo />)
    expect(screen.getByTestId('domain-info').textContent).toContain('No domain chosen')
    fireEvent.change(screen.getByTestId('domain-assign'), { target: { value: '3' } })
    expect(useDomainPick.getState().byCard.k1).toBe(3)
    expect(screen.getByTestId('domain-info').textContent).toContain('Physics')
  })
  it('each domain shows its sequence number, not the number of websites', () => {
    render(<DomainsButton />)
    fireEvent.click(screen.getByTestId('domains-btn'))
    const row = screen.getByTestId('domain-3')
    expect(row.textContent).toContain('3')
    expect(row.textContent).toContain('Physics')
    expect(row.textContent).not.toContain('154')
    fireEvent.change(screen.getByTestId('domains-search'), { target: { value: '3' } })
    expect(screen.getByTestId('domain-3')).toBeTruthy()
  })
})
