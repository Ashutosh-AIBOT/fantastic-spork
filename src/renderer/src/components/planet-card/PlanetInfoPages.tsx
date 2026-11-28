import React from 'react'
import { CARD_TYPES } from '../../../../shared/card-types'
import type { Person } from '../../../../shared/contracts/ipc'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import { factsOf } from '../../../../shared/planet-facts'
import { usePeople } from '../../lib/people'
import { useSpecialCardUi } from '../../lib/special-card-ui'

/** Earth Growth page showing card-type distribution across the planet. */
export function PlanetGrowthPage({ cards }: { cards: readonly DashboardProject[] }): React.JSX.Element {
  const userTypes = CARD_TYPES.filter((t) => !t.system)
  return (
    <div data-testid="planet-growth-page" className="s-549cf686">
      <header className="u-card page-header">
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 20V10M12 20V4M19 20v-7" /></svg>
        </span>
        <div>
          <h1 className="s-bc031727">Earth Growth & Card Ecosystem</h1>
          <p className="u-muted s-dbbc2377">Distribution of all {cards.length} active project cards across {userTypes.length} card types.</p>
        </div>
      </header>
      <section className="u-card">
        <div className="s-07eec17f">
          {userTypes.map((t) => {
            const count = cards.filter((c) => (c.cardType ?? 'freelance') === t.id).length
            return (
              <div key={t.id} className="u-s2 u-dyn-bd" style={{ padding: '10px 12px', borderRadius: 10, '--dyn-bd': `1px solid color-mix(in srgb, var(--accent) ${count > 0 ? 45 : 14}%, transparent)`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
                <span>{t.label}</span>
                <strong className={[(count > 0 ? 'u-accent' : 'u-muted')].filter(Boolean).join(' ')}>{count}</strong>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

/** About Earth / Planet page with detailed planet facts and systems overview. */
export function PlanetAboutPage({ planetId, planetName }: { planetId: string; planetName: string }): React.JSX.Element {
  const facts = factsOf(planetId)
  return (
    <div data-testid="planet-about-page" className="s-549cf686">
      <header className="u-card page-header">
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM3 15c3 1 15-4 18-6" /></svg>
        </span>
        <div>
          <h1 className="s-bc031727">About {planetName}</h1>
          <p className="u-muted s-dbbc2377">Planetary numbers, atmosphere, and life-support metrics for {planetName}.</p>
        </div>
      </header>
      <section className="u-card">
        <h3 className="s-a270944d">Planetary Facts</h3>
        <div className="s-cc5dcc5d">
          {(facts?.stats ?? []).map((f) => (
            <div key={f.label} className="u-s2 u-bd s-7d3f7e1f">
              <div className="u-muted s-a1145300">{f.label}</div>
              <div className="u-text s-51515b21">{f.value}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

/** Dynamically lists all user identities created on the active planet (zero hardcoded identities). */
export function PlanetIdentitiesPage({ people, planetName }: { people: readonly Person[]; planetName: string }): React.JSX.Element {
  const openIdentityCard = useSpecialCardUi((s) => s.openIdentityCard)
  return (
    <div data-testid="planet-identities-page" className="s-549cf686">
      <header className="u-card page-header">
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" /></svg>
        </span>
        <div>
          <h1 className="s-bc031727">Earthly Being Identities on {planetName} ({people.length})</h1>
          <p className="u-muted s-dbbc2377">Every account created on this planet is dynamically listed here.</p>
        </div>
      </header>
      {people.length === 0 ? <p className="u-muted">No identities created on {planetName} yet.</p> : (
        <div className="s-a3906fd0">
          {people.map((p) => (
            <div key={p.id} className="u-card u-s2 u-bd-accent-soft s-1e689039">
              <strong className="u-text s-7da4e821">👤 {p.name}</strong>
              <div className="u-muted s-11fcdc57">ID: {p.id}</div>
              <button
                type="button"
                onClick={() => {
                  void usePeople.getState().setActive(p.id)
                  openIdentityCard('overview')
                }}
                className="u-bd-accent-soft u-wash-accent u-text s-26cc2286"
              >
                Open Identity Card →
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
