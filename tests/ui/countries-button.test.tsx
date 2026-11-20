// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CountriesButton } from '../../src/renderer/src/components/browser/nav-mode/CountriesButton'
import { cardInCountry, useCountryPick } from '../../src/renderer/src/lib/country-pick'
import { cardInDomain, useDomainPick } from '../../src/renderer/src/lib/domain-pick'

beforeEach(() => { localStorage.clear(); useCountryPick.setState({ byCard: {}, filter: null }); useDomainPick.setState({ byCard: {}, filter: null }) })
afterEach(cleanup)

describe('Countries filter', () => {
  it('starts on All Countries, lists the 195 countries by continent, searches, and filters the cards', () => {
    render(<CountriesButton />)
    expect(screen.getByTestId('countries-btn').textContent).toContain('All Countries')
    fireEvent.click(screen.getByTestId('countries-btn'))
    expect(document.querySelectorAll('[data-testid^="country-"]:not([data-testid="country-none"])')).toHaveLength(195)
    fireEvent.change(screen.getByTestId('countries-search'), { target: { value: 'ind' } })
    expect(screen.getByTestId('country-IN')).toBeTruthy(); expect(screen.queryByTestId('country-FR')).toBeNull()
    fireEvent.click(screen.getByTestId('country-IN'))
    expect(screen.getByTestId('countries-btn').textContent).toContain('India'); expect(useCountryPick.getState().filter).toBe('IN')
    act(() => useCountryPick.getState().pick('card-in', 'IN'))
    const s = useCountryPick.getState()
    expect(cardInCountry(s, 'card-in')).toBe(true); expect(cardInCountry(s, 'card-other')).toBe(false)
  })
  it('works together with a domain: only the cards of that country AND that domain show; All shows everything', () => {
    useCountryPick.setState({ byCard: { a: 'IN', b: 'IN', c: 'FR' }, filter: 'IN' }); useDomainPick.setState({ byCard: { a: 3, b: 4, c: 3 }, filter: 3 })
    const shown = ['a', 'b', 'c'].filter((id) => cardInDomain(useDomainPick.getState(), id) && cardInCountry(useCountryPick.getState(), id))
    expect(shown).toEqual(['a'])
    useCountryPick.setState({ filter: null }); useDomainPick.setState({ filter: null })
    expect(['a', 'b', 'c'].filter((id) => cardInDomain(useDomainPick.getState(), id) && cardInCountry(useCountryPick.getState(), id))).toEqual(['a', 'b', 'c'])
  })
})
