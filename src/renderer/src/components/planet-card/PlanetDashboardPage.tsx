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
      <header style={{ ...card, background: 'linear-gradient(135deg, rgba(14,165,233,0.18), rgba(15,23,42,0.9))', border: '1px solid rgba(14,165,233,0.38)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 30px)', fontWeight: 800 }}>{kindIcon} L6 · {kindLabel}: {planetName}</h1>
          <p style={{ margin: '4px 0 0', color: '#cbd5e1', fontSize: 13 }}>
            {facts?.stats[0] ? `${facts.stats[0].label}: ${facts.stats[0].value} · ` : ''}Live telemetry, growth, and all identities on {planetName}.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => setTab('xomni')} style={{ padding: '8px 16px', borderRadius: 10, border: '1px solid rgba(139,92,246,0.5)', background: 'rgba(139,92,246,0.22)', color: '#f8fafc', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
            🤖 Open {planetName} Intelligence Xomni
          </button>
          <button type="button" onClick={() => closeSpecial()} style={{ padding: '8px 14px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.16)', background: 'rgba(15,23,42,0.65)', color: '#cbd5e1', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
            ↩️ Exit
          </button>
        </div>
      </header>

      {fieldEntries.length > 0 ? (
        <section style={card} data-testid="planet-custom-fields">
          <h3 style={{ margin: 0, fontSize: 15 }}>Custom Fields</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
            {fieldEntries.map(([k, v]) => (
              <div key={k} style={{ padding: 10, borderRadius: 8, background: 'rgba(15,23,42,0.72)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ fontSize: 11, color: muted, textTransform: 'uppercase' }}>{k}</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#f8fafc' }}>{v || '—'}</div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
        <div style={card}><div style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase' }}>Identities</div><div style={{ fontSize: 22, fontWeight: 800 }}>{identityCount}</div></div>
        <div style={card}><div style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase' }}>Workspaces</div><div style={{ fontSize: 22, fontWeight: 800 }}>{workspaceCount}</div></div>
        <div style={card}><div style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase' }}>Profiles</div><div style={{ fontSize: 22, fontWeight: 800 }}>{profileCount}</div></div>
        <div style={card}><div style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase' }}>Project Cards</div><div style={{ fontSize: 22, fontWeight: 800 }}>{cardCount}</div></div>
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
            <button key={item.tab} type="button" onClick={() => setTab(item.tab)} style={{ padding: 16, borderRadius: 12, background: 'rgba(15,23,42,0.75)', border: '1px solid rgba(255,255,255,0.1)', color: '#f8fafc', textAlign: 'left', display: 'grid', gap: 6, cursor: 'pointer' }}>
              <strong style={{ fontSize: 15 }}>{item.icon} {item.title}</strong>
              <span style={{ fontSize: 12.5, color: muted }}>{item.desc}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
