import React from 'react'
import { CountryDashboard } from '../components/country/CountryDashboard'
import { useCountry } from '../components/country/use-country'
import { countryByCode, flagOf, WORLD } from '../../../shared/countries'
import { useCountryPick } from '../lib/country-pick'
import { useCountryUi } from '../lib/country-ui'
import { ModalShell } from './ModalShell'

/** The country pages, over the whole app: the dashboard of the chosen country, and a second page that is coming soon. Mount once in the app. */
export function CountryHost(): React.JSX.Element | null {
  const { page, close } = useCountryUi()
  const filter = useCountryPick((s) => s.filter)
  const code = filter ?? WORLD.code // no country chosen = the whole world
  const { data, error, busy, refresh } = useCountry(page ? code : null)
  const c = countryByCode(code) ?? WORLD
  if (!page) return null
  return (
    <ModalShell title={page === 'dashboard' ? (filter ? 'Country dashboard' : 'World dashboard') : `More about ${c.name}`} icon={filter ? flagOf(code) : WORLD.flag} subtitle={c.name} label={`${c.name} ${page}`} wide onClose={close}>
      {page === 'more' ? (
        <section data-testid="country-more" style={{ padding: 24, display: 'grid', gap: 8 }}><h3 style={{ margin: 0 }}>🔜 Coming soon</h3><p style={{ margin: 0, color: '#94a3b8' }}>This page is for what comes next about {c.name}. For now everything is in the Dashboard.</p></section>
      ) : data ? <CountryDashboard data={data} busy={busy} error={error} onRefresh={() => void refresh()} /> : <p role="status" style={{ padding: 24 }}>{error ?? 'Loading…'}</p>}
    </ModalShell>
  )
}
