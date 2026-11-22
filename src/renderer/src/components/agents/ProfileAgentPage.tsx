import React, { useCallback, useEffect, useState } from 'react'
import type { AgentInfo } from '../../../../shared/contracts/collections'
import { useAgentPages } from '../../lib/agent-pages'
import { CardKeyField } from './CardKeyField'
import { ScopeAgentChat } from './ScopeAgentChat'

const panel: React.CSSProperties = { background: 'linear-gradient(180deg, rgba(255,255,255,.045), rgba(255,255,255,.02))', border: '1px solid rgba(167,139,250,.16)', borderRadius: 16, padding: '18px 22px' }
const tab = (on: boolean): React.CSSProperties => ({ padding: '8px 18px', borderRadius: 999, border: '1px solid rgba(255,255,255,.14)', background: on ? 'rgba(99,102,241,.4)' : 'transparent', color: 'inherit', cursor: 'pointer', fontWeight: on ? 700 : 500 })

/** Profile info (what the profile is, its cards and the key each card's agent uses) and Profile dashboard (the profile's agent: one chat with all its cards; pick a card to talk to its agent alone). */
export function ProfileAgentPage({ top }: { top: number }): React.JSX.Element | null {
  const page = useAgentPages((s) => s.page); const open = useAgentPages((s) => s.open)
  const [info, setInfo] = useState<AgentInfo | null>(null); const [error, setError] = useState(''); const [card, setCard] = useState<string | null>(null)
  const load = useCallback(() => { if (!page) return; void window.api.collections.agentInfo({ scope: 'profile', id: page.profileId }).then((r) => { if (r.ok) { setInfo(r.value); setError('') } else setError(r.error) }).catch((e) => setError(String(e))) }, [page])
  useEffect(() => { setInfo(null); setCard(null); load() }, [load])
  if (!page) return null
  const chosen = info?.cards.find((c) => c.id === card)
  return (
    <div className="info-page" role="dialog" aria-modal="true" aria-label={page.kind === 'info' ? 'Profile info' : 'Profile dashboard'} data-testid="profile-agent-page" style={{ top, background: 'radial-gradient(ellipse at 50% -10%, #1d2a66 0%, #14122b 38%, #0d0d17 75%)' }}>
      <main className="info-scroll">
        <div style={{ width: 'min(1040px, 100%)', margin: '0 auto', display: 'grid', gap: 18, padding: '28px 0' }}>
          <header style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 220 }}><small style={{ letterSpacing: '.2em', textTransform: 'uppercase', color: '#a5b4fc' }}>{info?.workspace || 'Profile'}</small><h2 style={{ margin: 0 }} data-testid="profile-agent-title">{info?.name ?? '…'}</h2></div>
            <button type="button" style={tab(page.kind === 'info')} onClick={() => open('info', page.profileId)}>ℹ️ Profile info</button>
            <button type="button" style={tab(page.kind === 'dashboard')} onClick={() => open('dashboard', page.profileId)}>📊 Profile dashboard</button>
            <button type="button" className="cosmic-btn-secondary" style={{ width: 'auto', padding: '8px 14px' }} onClick={() => useAgentPages.getState().close()}>Close (Esc)</button>
          </header>
          {error ? <p role="alert" style={{ color: '#fca5a5' }}>{error}</p> : null}
          {page.kind === 'info' ? (
            <section style={panel} aria-label="Cards and keys" data-testid="profile-info">
              <p style={{ margin: '0 0 12px', color: '#cbd5e1' }}>{info ? `${info.cards.length} cards in this profile. Each card's agent uses its own NVIDIA NIM key when it has one, and the global key when it has none.` : 'Loading…'}</p>
              <div style={{ display: 'grid', gap: 8 }}>{info?.cards.map((c) => <div key={c.id} data-testid="info-card" style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', padding: '8px 0', borderTop: '1px solid rgba(255,255,255,.06)' }}><span>🎴 {c.name}</span><CardKeyField card={c} onChanged={load} /></div>)}</div>
            </section>
          ) : (
            <>
              <section style={panel} aria-label="Profile agent"><ScopeAgentChat scope="profile" id={page.profileId} title={`Agent of ${info?.name ?? 'this profile'}`} hint="One chat with all the cards of this profile. Ask about anything in them, or tell it what to do: it asks the card agents and brings back one answer." suggestions={['What is new today?', 'Which sources are failing?', 'Summarise every card']} /></section>
              <section style={panel} aria-label="Cards">
                <h3 style={{ margin: '0 0 10px', fontSize: 14 }}>Talk to one card alone</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>{info?.cards.map((c) => <button key={c.id} type="button" data-testid="dash-card" style={tab(card === c.id)} onClick={() => setCard(card === c.id ? null : c.id)}>🎴 {c.name}</button>)}</div>
                {chosen ? <ScopeAgentChat scope="card" id={chosen.id} title={`Agent of ${chosen.name}`} suggestions={['What is new today?', 'Read now']} /> : null}
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
