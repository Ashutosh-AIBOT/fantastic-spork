import React from 'react'
import { factsOf } from '../../../../shared/planet-facts'
import { useSpecialCardUi } from '../../lib/special-card-ui'

/** Main dashboard page of the dedicated L6 Celestial Body Card (Planet / Star / Moon). */
export function PlanetDashboardPage({
  planetId,
  planetName,
  kind = 'planet',
  customFields,
  identityCount,
  workspaceCount,
  profileCount,
  cardCount
}: {
  planetId: string
  planetName: string
  kind?: string
  customFields?: Record<string, string>
  identityCount: number
  workspaceCount: number
  profileCount: number
  cardCount: number
}): React.JSX.Element {
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const closeSpecial = useSpecialCardUi((s) => s.closeSpecialCard)
  const facts = factsOf(planetId)
  const kindLabel = kind === 'star' ? 'Star Card' : kind === 'moon' ? 'Moon Card' : 'Planet Card'
  const fieldEntries = customFields ? Object.entries(customFields) : []

  return (
    <div data-testid="planet-dashboard-page" className="s-549cf686">
      <header className="card page-header s-f87cc095" data-tint="blue">
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM3 15c3 1 15-4 18-6" /></svg>
        </span>
        <div className="s-76cb05bf">
          <h1 data-testid="page-title" className="u-text s-febf4dca">L6 · {kindLabel}: {planetName}</h1>
          <p className="u-sec s-dbbc2377">
            {facts?.stats[0] ? `${facts.stats[0].label}: ${facts.stats[0].value} · ` : ''}Live telemetry, growth, and all identities on {planetName}.
          </p>
        </div>
        <div className="actions s-aea80b72">
          <button type="button" className="btn btn-primary" onClick={() => setTab('xomni')}>
            Open {planetName} Intelligence Xomni
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => closeSpecial()}>
            Exit
          </button>
        </div>
      </header>

      {fieldEntries.length > 0 ? (
        <section className="u-card" data-testid="planet-custom-fields">
          <h3 className="s-5ad538b1">Custom Fields</h3>
          <div className="s-a43846ae">
            {fieldEntries.map(([k, v]) => (
              <div key={k} className="u-s2 u-bd s-6116552f">
                <div className="u-muted s-aeace3fb">{k}</div>
                <div className="u-text s-ffae6290">{v || '—'}</div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div className="s-78d04401">
        <div className="u-card"><div className="u-muted s-aeace3fb">Identities</div><div className="s-e43ff47b">{identityCount}</div></div>
        <div className="u-card"><div className="u-muted s-aeace3fb">Workspaces</div><div className="s-e43ff47b">{workspaceCount}</div></div>
        <div className="u-card"><div className="u-muted s-aeace3fb">Profiles</div><div className="s-e43ff47b">{profileCount}</div></div>
        <div className="u-card"><div className="u-muted s-aeace3fb">Project Cards</div><div className="s-e43ff47b">{cardCount}</div></div>
      </div>

      <section className="u-card">
        <h3 className="s-a270944d">Explore {planetName}</h3>
        <div className="s-fcdbc8b1">
          {[
            { icon: '📈', title: `${planetName} Growth`, desc: `Card type coverage and identity progress across ${planetName}.`, tab: 'growth' },
            { icon: 'ℹ️', title: `About ${planetName}`, desc: 'Physical facts, atmosphere, habitability & civilizations.', tab: 'about' },
            { icon: '👥', title: 'All Identities & Cards', desc: `${identityCount} dynamic user identities and all collected cards.`, tab: 'identities' },
            { icon: '🤖', title: `${planetName} Intelligence Xomni`, desc: `Ask ${planetName}-level Xomni about everything here.`, tab: 'xomni' }
          ].map((item) => (
            <button key={item.tab} type="button" className="option-card u-text s-cc96fdd1" onClick={() => setTab(item.tab)}>
              <strong className="s-a428bafc">{item.icon} {item.title}</strong>
              <span className="u-muted s-9a27cea0">{item.desc}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
