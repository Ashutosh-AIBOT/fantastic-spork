import React from 'react'
import { countryByCode, flagOf, WORLD } from '../../../../shared/countries'
import { useCountryPick } from '../../lib/country-pick'
import { useCountryUi } from '../../lib/country-ui'
import { CountryDashboard } from './CountryDashboard'
import { useCountry } from './use-country'

/** The country page, full screen under the top bar like the planet pages: the dashboard of the chosen country (or of the whole world when none is chosen), or the second page that is coming soon. It has no close button: Esc or picking an item in a dropdown returns to the app. */
export function CountryInfoPage({ top }: { top: number }): React.JSX.Element | null {
  const page = useCountryUi((s) => s.page)
  const filter = useCountryPick((s) => s.filter)
  const code = filter ?? WORLD.code // no country chosen = the whole world
  const { data, error, busy, refresh } = useCountry(page ? code : null)
  const c = countryByCode(code) ?? WORLD
  if (!page) return null
  const flag = filter ? flagOf(code) : WORLD.flag
  const title = `${c.name} · ${page === 'dashboard' ? 'About' : 'More'}`
  return (
    <div className="info-page" role="dialog" aria-modal="true" aria-label={title} data-testid="country-page" style={{ top }}>
      <header className="info-head"><div><h2>{flag} {title}</h2><p>{page === 'dashboard' ? (filter ? 'Everything the app knows about this country, read once a day' : 'Everything the app knows about the whole world, read once a day') : 'Coming soon'}</p></div></header>
      <main className="info-scroll">
        <div style={{ width: 'min(1240px, 100%)', margin: '0 auto' }}>
          {page === 'more' ? (
            <section data-testid="country-more" style={{ padding: '8px 0', display: 'grid', gap: 8 }}><h3 style={{ margin: 0 }}>🔜 Coming soon</h3><p style={{ margin: 0, color: 'var(--text-muted)' }}>This page is for what comes next about {c.name}. For now everything is in About.</p></section>
          ) : data ? <CountryDashboard data={data} busy={busy} error={error} onRefresh={() => void refresh()} /> : <p role="status">{error ?? 'Loading…'}</p>}
        </div>
      </main>
    </div>
  )
}
