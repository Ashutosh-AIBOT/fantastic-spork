// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CountriesButton } from '../../src/renderer/src/components/browser/nav-mode/CountriesButton'
import { DomainsButton } from '../../src/renderer/src/components/browser/nav-mode/DomainsButton'
import { CosmosInfoHost } from '../../src/renderer/src/components/cosmos-info'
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

describe('Countries dropdown and the Information section of the Domains dropdown', () => {
  it('the Countries dropdown has World and the countries and no Information section', () => {
    render(<CountriesButton />)
    fireEvent.click(screen.getByTestId('countries-btn'))
    expect(screen.queryByTestId('info-section-country')).toBeNull(); expect(screen.getByTestId('country-none').textContent).toContain('World')
    expect(screen.getByRole('menu').textContent).not.toMatch(/Information/)
  })
  it('the Domains dropdown opens with Information: About and More of the chosen country, or of the whole world; About opens the dashboard, More says coming soon', async () => {
    countryGet.mockImplementation(async (code: string) => ({ ok: true, value: code === 'WORLD' ? { ...india, definition: { ...india.definition, code: 'WORLD', name: 'World', currency: 'USD', capital: null, region: null, income: null } } : india }))
    render(<><CountriesButton /><DomainsButton /><CosmosInfoHost /></>)
    fireEvent.click(screen.getByLabelText('Domain selector'))
    expect(screen.getByRole('menu').firstElementChild!.getAttribute('data-testid')).toBe('info-section-country'); expect(screen.getByTestId('info-section-country').textContent).toMatch(/World · About.*World · More/)
    fireEvent.click(screen.getByTestId('info-country-about'))
    const dash = await screen.findByTestId('country-dashboard'); expect(countryGet).toHaveBeenCalledWith('WORLD'); expect(dash.textContent).toContain('All countries together')
    act(() => useCountryUi.getState().close())
    fireEvent.click(screen.getByTestId('countries-btn')); fireEvent.click(screen.getByTestId('country-IN'))
    fireEvent.click(screen.getByLabelText('Domain selector')); expect(screen.getByTestId('info-section-country').textContent).toMatch(/India · About.*India · More/)
    fireEvent.click(screen.getByTestId('info-country-about'))
    expect((await screen.findByTestId('country-dashboard')).textContent).toContain('Capital New Delhi'); expect(countryGet).toHaveBeenLastCalledWith('IN')
    act(() => useCountryUi.getState().open('more')); expect(await screen.findByTestId('country-more')).toBeTruthy()
  })
  it('a country page fills the app like the planet pages: the top bar keeps the dropdowns up to Domains (labelled with the page), the Card dropdown goes, and Esc or picking returns', async () => {
    useCountryPick.setState({ filter: 'IN' })
    const { renderHook } = await import('@testing-library/react')
    const { useInfoClass } = await import('../../src/renderer/src/lib/cosmos-info')
    expect(renderHook(() => useInfoClass()).result.current).toBe('')
    render(<><CountriesButton /><DomainsButton /><CosmosInfoHost /></>)
    act(() => useCountryUi.getState().open('dashboard'))
    expect(renderHook(() => useInfoClass()).result.current).toBe(' is-info is-info-10')
    expect(screen.getByLabelText('Domain selector').textContent).toContain('India · About')
    expect(await screen.findByTestId('country-page')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' }); expect(screen.queryByTestId('country-page')).toBeNull()
    act(() => useCountryUi.getState().open('more')); expect(screen.getByLabelText('Domain selector').textContent).toContain('India · More')
    fireEvent.click(screen.getByLabelText('Domain selector')); fireEvent.click(screen.getByTestId('domain-3')); expect(screen.queryByTestId('country-page')).toBeNull()
  })
})
