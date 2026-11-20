import React from 'react'
import { countryByCode, flagOf } from '../../../../shared/countries'
import { useCountryPick } from '../../lib/country-pick'
import { useCountryUi } from '../../lib/country-ui'
import { formatValue } from './format'
import { useCountry } from './use-country'

/** In the bar under the address bar: when a country is chosen, its name and a few facts, and two buttons — Dashboard (everything about the country) and More (coming soon). */
export function CountryBar(): React.JSX.Element | null {
  const code = useCountryPick((s) => s.filter)
  const open = useCountryUi((s) => s.open)
  const { data } = useCountry(code)
  const c = countryByCode(code)
  if (!c || !code) return null
  const d = data?.definition
  const pop = data?.indicators.find((i) => i.id === 'population')
  const facts = [d?.capital ? `Capital ${d.capital}` : null, d?.region ?? null, pop ? formatValue(pop.value, pop.unit) : null, d?.currency ?? null].filter(Boolean).join(' · ')
  return (
    <div className="country-bar" data-testid="country-bar" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 6px', minWidth: 0 }}>
      <span style={{ fontSize: 16 }} aria-hidden>{flagOf(code)}</span>
      <b style={{ fontSize: 13, whiteSpace: 'nowrap' }}>{c.name}</b>
      <small style={{ color: '#94a3b8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{facts}</small>
      <button type="button" className="cosmic-btn-primary" data-testid="country-dashboard-btn" style={{ width: 'auto', padding: '3px 12px', fontSize: 12 }} onClick={() => open('dashboard')}>📊 Dashboard</button>
      <button type="button" className="cosmic-btn-secondary" data-testid="country-more-btn" style={{ width: 'auto', padding: '3px 12px', fontSize: 12 }} onClick={() => open('more')}>🔜 More</button>
    </div>
  )
}
