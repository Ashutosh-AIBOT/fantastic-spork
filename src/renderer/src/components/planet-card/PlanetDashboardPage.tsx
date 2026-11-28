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
    <div data-testid="planet-dashboard-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 18 }}>
      <header className="card page-header" data-tint="blue" style={{ flexWrap: 'wrap', gap: 16 }}>
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM3 15c3 1 15-4 18-6" /></svg>
        </span>
        <div style={{ flex: '1 1 220px', minWidth: 0 }}>
          <h1 data-testid="page-title" className="u-text" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 28px)', fontWeight: 600 }}>L6 · {kindLabel}: {planetName}</h1>
          <p className="u-sec" style={{ margin: '2px 0 0', fontSize: 13 }}>
            {facts?.stats[0] ? `${facts.stats[0].label}: ${facts.stats[0].value} · ` : ''}Live telemetry, growth, and all identities on {planetName}.
          </p>
        </div>
        <div className="actions" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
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
          <h3 style={{ margin: 0, fontSize: 15 }}>Custom Fields</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
            {fieldEntries.map(([k, v]) => (
              <div key={k} className="u-s2 u-bd" style={{ padding: 10, borderRadius: 8 }}>
                <div className="u-muted" style={{ fontSize: 11, textTransform: 'uppercase' }}>{k}</div>
                <div className="u-text" style={{ fontSize: 14, fontWeight: 700 }}>{v || '—'}</div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
        <div className="u-card"><div className="u-muted" style={{ fontSize: 11, textTransform: 'uppercase' }}>Identities</div><div style={{ fontSize: 22, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{identityCount}</div></div>
        <div className="u-card"><div className="u-muted" style={{ fontSize: 11, textTransform: 'uppercase' }}>Workspaces</div><div style={{ fontSize: 22, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{workspaceCount}</div></div>
        <div className="u-card"><div className="u-muted" style={{ fontSize: 11, textTransform: 'uppercase' }}>Profiles</div><div style={{ fontSize: 22, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{profileCount}</div></div>
        <div className="u-card"><div className="u-muted" style={{ fontSize: 11, textTransform: 'uppercase' }}>Project Cards</div><div style={{ fontSize: 22, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{cardCount}</div></div>
      </div>

      <section className="u-card">
        <h3 style={{ margin: 0, fontSize: 17 }}>Explore {planetName}</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
          {[
            { icon: '📈', title: `${planetName} Growth`, desc: `Card type coverage and identity progress across ${planetName}.`, tab: 'growth' },
            { icon: 'ℹ️', title: `About ${planetName}`, desc: 'Physical facts, atmosphere, habitability & civilizations.', tab: 'about' },
            { icon: '👥', title: 'All Identities & Cards', desc: `${identityCount} dynamic user identities and all collected cards.`, tab: 'identities' },
            { icon: '🤖', title: `${planetName} Intelligence Xomni`, desc: `Ask ${planetName}-level Xomni about everything here.`, tab: 'xomni' }
          ].map((item) => (
            <button key={item.tab} type="button" className="option-card u-text" onClick={() => setTab(item.tab)} style={{ textAlign: 'left', display: 'grid', gap: 6, cursor: 'pointer' }}>
              <strong style={{ fontSize: 15 }}>{item.icon} {item.title}</strong>
              <span className="u-muted" style={{ fontSize: 12.5 }}>{item.desc}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
