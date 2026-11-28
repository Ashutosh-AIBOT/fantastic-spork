import React from 'react'
import { factsOf } from '../../../../shared/planet-facts'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { card, muted } from '../smart-ai/person/ui'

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
  const kindIcon = kind === 'star' ? '☀️' : kind === 'moon' ? '🌙' : '🪐'
  const fieldEntries = customFields ? Object.entries(customFields) : []

  return (
    <div data-testid="planet-dashboard-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 18 }}>
      <header className="card" data-tint="blue" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1 data-testid="page-title" style={{ margin: 0, fontFamily: 'var(--font-title)', fontSize: 'clamp(22px, 2.6vw, 30px)', fontWeight: 700, color: 'var(--text)' }}>{kindIcon} L6 · {kindLabel}: {planetName}</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 13 }}>
            {facts?.stats[0] ? `${facts.stats[0].label}: ${facts.stats[0].value} · ` : ''}Live telemetry, growth, and all identities on {planetName}.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={() => setTab('xomni')}>
            🤖 Open {planetName} Intelligence Xomni
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => closeSpecial()}>
            ↩️ Exit
          </button>
        </div>
      </header>

      {fieldEntries.length > 0 ? (
        <section style={card} data-testid="planet-custom-fields">
          <h3 style={{ margin: 0, fontSize: 15 }}>Custom Fields</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
            {fieldEntries.map(([k, v]) => (
              <div key={k} style={{ padding: 10, borderRadius: 8, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 11, color: muted, textTransform: 'uppercase' }}>{k}</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>{v || '—'}</div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
        <div style={card}><div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Identities</div><div style={{ fontSize: 22, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{identityCount}</div></div>
        <div style={card}><div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Workspaces</div><div style={{ fontSize: 22, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{workspaceCount}</div></div>
        <div style={card}><div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Profiles</div><div style={{ fontSize: 22, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{profileCount}</div></div>
        <div style={card}><div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Project Cards</div><div style={{ fontSize: 22, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{cardCount}</div></div>
      </div>

      <section style={card}>
        <h3 style={{ margin: 0, fontSize: 17 }}>Explore {planetName}</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
          {[
            { icon: '📈', title: `${planetName} Growth`, desc: `Card type coverage and identity progress across ${planetName}.`, tab: 'growth' },
            { icon: 'ℹ️', title: `About ${planetName}`, desc: 'Physical facts, atmosphere, habitability & civilizations.', tab: 'about' },
            { icon: '👥', title: 'All Identities & Cards', desc: `${identityCount} dynamic user identities and all collected cards.`, tab: 'identities' },
            { icon: '🤖', title: `${planetName} Intelligence Xomni`, desc: `Ask ${planetName}-level Xomni about everything here.`, tab: 'xomni' }
          ].map((item) => (
            <button key={item.tab} type="button" className="option-card" onClick={() => setTab(item.tab)} style={{ color: 'var(--text)', textAlign: 'left', display: 'grid', gap: 6, cursor: 'pointer' }}>
              <strong style={{ fontSize: 15 }}>{item.icon} {item.title}</strong>
              <span style={{ fontSize: 12.5, color: muted }}>{item.desc}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
