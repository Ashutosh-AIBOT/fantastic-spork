import React from 'react'
import { CARD_TYPES } from '../../../../shared/card-types'
import type { Person } from '../../../../shared/contracts/ipc'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import { factsOf } from '../../../../shared/planet-facts'
import { usePeople } from '../../lib/people'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { card, muted } from '../smart-ai/person/ui'

/** Earth Growth page showing card-type distribution across the planet. */
export function PlanetGrowthPage({ cards }: { cards: readonly DashboardProject[] }): React.JSX.Element {
  const userTypes = CARD_TYPES.filter((t) => !t.system)
  return (
    <div data-testid="planet-growth-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 18 }}>
      <header style={card}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>📈 Earth Growth & Card Ecosystem</h1>
        <p style={{ margin: '4px 0 0', color: muted, fontSize: 13 }}>Distribution of all {cards.length} active project cards across {userTypes.length} card types.</p>
      </header>
      <section style={card}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
          {userTypes.map((t) => {
            const count = cards.filter((c) => (c.cardType ?? 'freelance') === t.id).length
            return (
              <div key={t.id} style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(15,23,42,0.72)', border: `1px solid rgba(${t.accent}, ${count > 0 ? 0.45 : 0.14})`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
                <span>{t.label}</span>
                <strong style={{ color: count > 0 ? `rgb(${t.accent})` : '#64748b' }}>{count}</strong>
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
    <div data-testid="planet-about-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 18 }}>
      <header style={card}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>ℹ️ About {planetName}</h1>
        <p style={{ margin: '4px 0 0', color: muted, fontSize: 13 }}>Planetary numbers, atmosphere, and life-support metrics for {planetName}.</p>
      </header>
      <section style={card}>
        <h3 style={{ margin: 0, fontSize: 17 }}>Planetary Facts</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
          {(facts?.stats ?? []).map((f) => (
            <div key={f.label} style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>{f.label}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#f8fafc', marginTop: 2 }}>{f.value}</div>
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
    <div data-testid="planet-identities-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 18 }}>
      <header style={card}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>👥 Earthly Being Identities on {planetName} ({people.length})</h1>
        <p style={{ margin: '4px 0 0', color: muted, fontSize: 13 }}>Every account created on this planet is dynamically listed here.</p>
      </header>
      {people.length === 0 ? <p style={{ color: muted }}>No identities created on {planetName} yet.</p> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: 12 }}>
          {people.map((p) => (
            <div key={p.id} style={{ ...card, background: 'rgba(15,23,42,0.78)', border: '1px solid rgba(139,92,246,0.3)', gap: 10 }}>
              <strong style={{ fontSize: 16, color: '#f8fafc' }}>👤 {p.name}</strong>
              <div style={{ fontSize: 12, color: muted }}>ID: {p.id}</div>
              <button
                type="button"
                onClick={() => {
                  void usePeople.getState().setActive(p.id)
                  openIdentityCard('overview')
                }}
                style={{ justifySelf: 'start', padding: '6px 12px', borderRadius: 8, border: '1px solid rgba(139,92,246,0.45)', background: 'rgba(139,92,246,0.2)', color: '#f8fafc', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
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
