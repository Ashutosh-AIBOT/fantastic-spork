// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CountriesButton } from '../../src/renderer/src/components/browser/nav-mode/CountriesButton'
import { DomainsButton } from '../../src/renderer/src/components/browser/nav-mode/DomainsButton'
import { DomainHost } from '../../src/renderer/src/layout/DomainHost'
import { useDomainUi } from '../../src/renderer/src/lib/domain-ui'
import { useDomainPick } from '../../src/renderer/src/lib/domain-pick'
import { CountryHost } from '../../src/renderer/src/layout/CountryHost'
import { useCountryPick } from '../../src/renderer/src/lib/country-pick'
import { useCountryUi } from '../../src/renderer/src/lib/country-ui'

const india = {
  definition: { code: 'IN', name: 'India', continent: 'AS', iso3: 'IND', currency: 'INR', capital: 'New Delhi', region: 'South Asia', income: 'Lower middle income', lat: 28.6, lon: 77.2 },
  updatedAt: '2026-11-20T12:00:00.000Z',
  money: { currency: 'INR', perUsd: 90, perEur: 100, perGbp: 112, goldUsdPerOz: 3100, silverUsdPerOz: 31, goldPerGramLocal: 8970.3, silverPerGramLocal: 89.7, ratesAt: '2026-11-20T00:02:32.000Z', metalsAt: '2026-11-20T11:13:06.000Z' },
  indicators: [{ id: 'population', label: 'Population', group: 'society', unit: 'people', date: '2025', value: 1463865525 }, { id: 'lifeExpectancy', label: 'Life expectancy at birth', group: 'health', unit: 'years', date: '2024', value: 72.235 }, { id: 'gdp', label: 'GDP (current US$)', group: 'economy', unit: 'usd', date: '2025', value: 3956067115771 }]
}
let countryGet: ReturnType<typeof vi.fn>; let countryRefresh: ReturnType<typeof vi.fn>
beforeEach(() => {
  localStorage.clear(); useCountryPick.setState({ byCard: {}, filter: null }); useCountryUi.setState({ page: null })
  countryGet = vi.fn(async () => ({ ok: true, value: india })); countryRefresh = vi.fn(async () => ({ ok: true, value: { countries: 195, at: 'x', failed: [] } }))
  ;(window as any).api = { collections: { countryGet, countryRefresh } }
})
afterEach(cleanup)

describe('Information section of the Countries dropdown', () => {
  it('opens with Information first (About and More of the world, or of the chosen country), then World and the countries', async () => {
    render(<CountriesButton />)
    fireEvent.click(screen.getByTestId('countries-btn'))
    const menu = screen.getByRole('menu'); const first = menu.firstElementChild!
    expect(first.getAttribute('data-testid')).toBe('info-section-country'); expect(first.textContent).toMatch(/Information.*World · About.*World · More/)
    expect(screen.getByTestId('country-none').textContent).toContain('World')
    fireEvent.click(screen.getByTestId('country-IN')); fireEvent.click(screen.getByTestId('countries-btn'))
    expect(screen.getByTestId('info-section-country').textContent).toMatch(/India · About.*India · More/)
  })
  it('About opens the whole-screen dashboard: of the country, or of the whole world when World is chosen; More says coming soon', async () => {
    countryGet.mockImplementation(async (code: string) => ({ ok: true, value: code === 'WORLD' ? { ...india, definition: { ...india.definition, code: 'WORLD', name: 'World', currency: 'USD', capital: null, region: null, income: null } } : india }))
    render(<><CountriesButton /><CountryHost /></>)
    fireEvent.click(screen.getByTestId('countries-btn')); fireEvent.click(screen.getByTestId('info-country-about'))
    const dash = await screen.findByTestId('country-dashboard'); expect(countryGet).toHaveBeenCalledWith('WORLD'); expect(dash.textContent).toContain('All countries together'); expect(dash.textContent).not.toMatch(/1 US dollar/)
    act(() => useCountryUi.getState().close())
    fireEvent.click(screen.getByTestId('countries-btn')); fireEvent.click(screen.getByTestId('country-IN')); fireEvent.click(screen.getByTestId('countries-btn')); fireEvent.click(screen.getByTestId('info-country-about'))
    expect((await screen.findByTestId('country-dashboard')).textContent).toContain('Capital New Delhi'); expect(countryGet).toHaveBeenLastCalledWith('IN')
    act(() => useCountryUi.getState().open('more')); expect(await screen.findByTestId('country-more')).toBeTruthy()
  })
})

describe('Information section of the Domains dropdown', () => {
  it('opens with Information first, and About / More open their pages over the app', async () => {
    useDomainPick.setState({ byCard: {}, filter: 3 }); useDomainUi.setState({ page: null })
    ;(window as any).api.websiteScrapers = { scopeView: async () => ({ ok: true, value: { domains: { 3: { on: 5, total: 154 } }, groups: {}, overrides: {}, projectId: 'global' } }) }
    render(<><DomainsButton /><DomainHost /></>)
    fireEvent.click(screen.getByLabelText('Domain selector'))
    expect(screen.getByRole('menu').firstElementChild!.getAttribute('data-testid')).toBe('info-section-domain')
    fireEvent.click(screen.getByTestId('info-domain-about'))
    const about = await screen.findByTestId('domain-about'); expect(about.textContent).toContain('Physics'); expect(about.textContent).toMatch(/154/); await waitFor(() => expect(about.textContent).toMatch(/5 on/))
    act(() => useDomainUi.getState().open('more')); expect(await screen.findByTestId('domain-more')).toBeTruthy()
  })
})
