// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CountryBar } from '../../src/renderer/src/components/country/CountryBar'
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

describe('country pages', () => {
  it('shows nothing for All Countries; a chosen country shows its facts and two buttons', async () => {
    const { container } = render(<CountryBar />); expect(container.textContent).toBe('')
    act(() => useCountryPick.getState().setFilter('IN'))
    expect(screen.getByTestId('country-bar').textContent).toContain('India')
    await waitFor(() => expect(screen.getByTestId('country-bar').textContent).toContain('Capital New Delhi'))
    expect(screen.getByTestId('country-bar').textContent).toMatch(/1\.46 billion people/)
    expect(screen.getByTestId('country-dashboard-btn')).toBeTruthy(); expect(screen.getByTestId('country-more-btn')).toBeTruthy()
  })
  it('Dashboard opens the whole-screen page with money, gold, economy, health and when it was read; Read now refreshes; More says coming soon', async () => {
    useCountryPick.setState({ filter: 'IN' })
    render(<><CountryBar /><CountryHost /></>)
    fireEvent.click(screen.getByTestId('country-dashboard-btn'))
    const money = await screen.findByTestId('country-money')
    expect(money.textContent).toMatch(/1 US dollar.*90 INR/); expect(money.textContent).toMatch(/Gold per gram here.*8,970\.3 INR/); expect(money.textContent).toMatch(/\$3,100/)
    expect(screen.getByTestId('country-health').textContent).toMatch(/72\.2 years/); expect(screen.getByTestId('country-economy').textContent).toMatch(/\$3\.96 trillion/)
    expect(screen.getByTestId('country-updated').textContent).toMatch(/once a day/)
    fireEvent.click(screen.getByTestId('country-refresh')); await waitFor(() => expect(countryRefresh).toHaveBeenCalled())
    act(() => useCountryUi.getState().open('more'))
    expect(await screen.findByTestId('country-more')).toBeTruthy(); expect(screen.queryByTestId('country-dashboard')).toBeNull()
  })
  it('a country not read yet says so', async () => {
    countryGet.mockResolvedValue({ ok: true, value: { ...india, updatedAt: null, money: { ...india.money, perUsd: null, perEur: null, perGbp: null, goldUsdPerOz: null, goldPerGramLocal: null, silverUsdPerOz: null, silverPerGramLocal: null }, indicators: [] } })
    useCountryPick.setState({ filter: 'IN' }); render(<CountryHost />); act(() => useCountryUi.getState().open('dashboard'))
    expect((await screen.findByTestId('country-updated')).textContent).toMatch(/Not read yet/); expect(screen.getByTestId('country-health').textContent).toMatch(/No data yet/)
  })
})
