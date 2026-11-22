import React, { useCallback, useEffect, useMemo, useState } from 'react'
import type { AgentInfo } from '../../../../shared/contracts/collections'
import { useAgentPages } from '../../lib/agent-pages'
import { AgentStyles } from './AgentStyles'
import { CardKeyField } from './CardKeyField'
import { ScopeAgentChat } from './ScopeAgentChat'

const COLOR = { card: '#22c55e', tab: '#38bdf8', global: '#facc15', none: '#f87171' } as const
const LABEL = { card: 'Own key', tab: 'Tab key', global: 'Global key', none: 'No key' } as const

/** Profile info (the profile at a glance, which key each card's agent uses) and Profile dashboard (the profile's agent: one chat with all its cards; or pick a card to talk to its agent alone). */
export function ProfileAgentPage({ top }: { top: number }): React.JSX.Element | null {
  const page = useAgentPages((s) => s.page); const open = useAgentPages((s) => s.open)
  const [info, setInfo] = useState<AgentInfo | null>(null); const [error, setError] = useState(''); const [card, setCard] = useState<string | null>(null); const [q, setQ] = useState('')
  const load = useCallback(() => { if (!page) return; void window.api.collections.agentInfo({ scope: 'profile', id: page.profileId }).then((r) => { if (r.ok) { setInfo(r.value); setError('') } else setError(r.error) }).catch((e) => setError(String(e))) }, [page?.profileId]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setInfo(null); setQ(''); load() }, [load])
  useEffect(() => { setCard(page?.cardId ?? null) }, [page?.profileId, page?.cardId])
  const cards = info?.cards ?? []
  const stats = useMemo(() => ({ sites: cards.reduce((n, c) => n + c.sites, 0), own: cards.filter((c) => c.key === 'card' || c.key === 'tab').length, global: cards.filter((c) => c.key === 'global').length, none: cards.filter((c) => c.key === 'none').length }), [cards])
  if (!page) return null
  const chosen = cards.find((c) => c.id === card)
  const shown = cards.filter((c) => !q.trim() || c.name.toLowerCase().includes(q.trim().toLowerCase()))
  const pct = (n: number): string => `${cards.length ? (n / cards.length) * 100 : 0}%`
  return (
    <div className="info-page" role="dialog" aria-modal="true" aria-label={page.kind === 'info' ? 'Profile info' : 'Profile dashboard'} data-testid="profile-agent-page" style={{ top, background: 'radial-gradient(ellipse at 50% -10%, #1d2a66 0%, #14122b 38%, #0d0d17 75%)' }}>
      <AgentStyles />
      <main className="info-scroll">
        <div className="pa-wrap">
          <header className="pa-hero">
            <div className="pa-eyebrow">{info?.workspace || 'Workspace'} · Profile</div>
            <h2 className="pa-title" data-testid="profile-agent-title">{info?.name ?? '…'}</h2>
            <p className="pa-sub">{page.kind === 'info' ? 'What this profile holds, and which NVIDIA NIM key each card\'s agent uses: its own key first, the global key when it has none.' : 'One agent for every card of this profile. Ask it anything, or tell it what to do: it asks the card agents and brings back one answer.'}</p>
            <nav className="pa-bar" aria-label="Profile pages">
              <button type="button" className={`pa-tab${page.kind === 'info' ? ' on' : ''}`} onClick={() => open('info', page.profileId)}>ℹ️ Profile info</button>
              <button type="button" className={`pa-tab${page.kind === 'dashboard' ? ' on' : ''}`} onClick={() => open('dashboard', page.profileId)}>📊 Profile dashboard</button>
              <button type="button" className="pa-close" onClick={() => useAgentPages.getState().close()}>Close · Esc</button>
            </nav>
          </header>
          {error ? <p role="alert" style={{ color: '#fca5a5', margin: 0 }}>{error}</p> : null}
          <div className="pa-stats" data-testid="profile-stats">
            <div className="pa-stat"><b>{cards.length}</b><small>Cards</small></div>
            <div className="pa-stat"><b>{stats.sites.toLocaleString('en-US')}</b><small>Websites followed</small></div>
            <div className="pa-stat"><b style={{ color: COLOR.card }}>{stats.own}</b><small>Cards with their own key</small></div>
            <div className="pa-stat"><b style={{ color: COLOR.global }}>{stats.global}</b><small>Cards on the global key</small></div>
          </div>
          {page.kind === 'info' ? (
            <>
              <section className="pa-panel" aria-label="Key coverage">
                <h3>Which key answers for this profile</h3>
                <p className="pa-muted">{stats.none > 0 ? `${stats.none} card${stats.none === 1 ? ' has' : 's have'} no key at all: set a card key here, or the global key in settings.` : 'Every card has a key. A card key is used first; the global key answers for the others.'}</p>
                <div className="pa-cover" role="img" aria-label="Key coverage">{(['card', 'global', 'none'] as const).map((k) => <i key={k} style={{ width: pct(cards.filter((c) => (k === 'card' ? c.key === 'card' || c.key === 'tab' : c.key === k)).length), background: COLOR[k] }} />)}</div>
                <div className="pa-legend">{(['card', 'global', 'none'] as const).map((k) => <span key={k}><span className="pa-dot" style={{ background: COLOR[k] }} />{LABEL[k]}</span>)}</div>
              </section>
              <section className="pa-panel" aria-label="Cards and keys" data-testid="profile-info">
                <h3>Cards</h3><p className="pa-muted">Each card has its own agent. Open its chat from the dashboard.</p>
                <div className="pa-grid">{shown.map((c) => (
                  <article key={c.id} className="pa-card" data-testid="info-card">
                    <div><h4>🎴 {c.section}</h4><small style={{ color: '#94a3b8' }}>{c.sites ? `${c.sites} websites` : 'websites not counted'}</small></div>
                    <CardKeyField card={c} onChanged={load} />
                    <div className="pa-row"><span /><button type="button" className="pa-btn" onClick={() => open('dashboard', page.profileId, c.id)}>Talk to this card ➤</button></div>
                  </article>))}</div>
                {cards.length === 0 && !error ? <p className="pa-muted">Loading…</p> : null}
              </section>
            </>
          ) : (
            <div className="pa-split">
              <section className="pa-panel" aria-label="Profile agent"><ScopeAgentChat scope="profile" id={page.profileId} title={`Agent of ${info?.name ?? 'this profile'}`} hint={`Asks the ${cards.length || ''} cards of this profile`} suggestions={['What is new today?', 'Which sources are failing?', 'Summarise every card']} /></section>
              <section className="pa-panel" aria-label="Cards">
                <h3>Talk to one card alone</h3><p className="pa-muted">Pick a card to chat with its agent only.</p>
                <input className="pa-search" aria-label="Find a card" placeholder="Find a card…" value={q} onChange={(e) => setQ(e.target.value)} />
                <div className="pa-list">{shown.map((c) => <button key={c.id} type="button" data-testid="dash-card" className={`pa-pick${card === c.id ? ' on' : ''}`} onClick={() => setCard(card === c.id ? null : c.id)}><span>🎴 {c.section}</span><span className={`pa-chip ${c.key}`}>{c.sites || '–'}</span></button>)}</div>
              </section>
              {chosen ? <section className="pa-panel" style={{ gridColumn: '1 / -1' }} aria-label="Card agent"><ScopeAgentChat scope="card" id={chosen.id} title={`Agent of ${chosen.name}`} hint={`${chosen.sites} websites · ${LABEL[chosen.key].toLowerCase()}`} suggestions={['What is new today?', 'Read now']} /></section> : null}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
