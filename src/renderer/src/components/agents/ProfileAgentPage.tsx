import React, { useCallback, useEffect, useMemo, useState } from 'react'
import type { AgentCardInfo, AgentInfo, AgentStep } from '../../../../shared/contracts/collections'
import { useProfileStore } from '../../hooks/useProfiles'
import { useAgentPages } from '../../lib/agent-pages'
import { AgentStyles } from './AgentStyles'
import { CardKeyField } from './CardKeyField'
import { ScopeAgentChat } from './ScopeAgentChat'

const KEY_WORD = { card: 'Own key', tab: 'Tab key', global: 'Global key', none: 'No key' } as const

/** Left list shared by both pages: the profile itself, then each card, one by one. */
function CardList({ cards, selected, onSelect, first, search }: { cards: AgentCardInfo[]; selected: string | null; onSelect: (id: string | null) => void; first: string; search: boolean }): React.JSX.Element {
  const [q, setQ] = useState(''); const shown = cards.filter((c) => !q.trim() || c.name.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <nav className="pa-side" aria-label="Cards">
      <h3>Profile</h3>
      <button type="button" className={`pa-nav${selected === null ? ' on' : ''}`} onClick={() => onSelect(null)} data-testid="nav-profile"><span>{first}</span></button>
      <h3 style={{ marginTop: 14 }}>Cards ({cards.length})</h3>
      {search && cards.length > 8 ? <input className="pa-search" aria-label="Find a card" placeholder="Find a card" value={q} onChange={(e) => setQ(e.target.value)} /> : null}
      <div style={{ display: 'grid', gap: 2, maxHeight: 420, overflow: 'auto' }}>
        {shown.map((c) => <button key={c.id} type="button" data-testid="dash-card" className={`pa-nav${selected === c.id ? ' on' : ''}`} onClick={() => onSelect(selected === c.id ? null : c.id)}><span><span className={`pa-dot ${c.key}`} />{c.section}</span><small>{c.sites || ''}</small></button>)}
      </div>
    </nav>
  )
}

/** Profile info (the profile, then each card one by one with its websites and key) and Profile dashboard (the control room: the agents on the left, the conversation in the middle, what the agents just did on the right). */
export function ProfileAgentPage({ top }: { top: number }): React.JSX.Element | null {
  const page = useAgentPages((s) => s.page); const open = useAgentPages((s) => s.open)
  const [info, setInfo] = useState<AgentInfo | null>(null); const [error, setError] = useState(''); const [card, setCard] = useState<string | null>(null)
  const [activity, setActivity] = useState<AgentStep[] | null | undefined>(undefined) // undefined: nothing asked yet; null: asking now
  const load = useCallback(() => { if (!page) return; void window.api.collections.agentInfo({ scope: 'profile', id: page.profileId }).then((r) => { if (r.ok) { setInfo(r.value); setError('') } else setError(r.error) }).catch((e) => setError(String(e))) }, [page?.profileId]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setInfo(null); setActivity(undefined); load() }, [load])
  useEffect(() => { setCard(page?.cardId ?? null) }, [page?.profileId, page?.cardId])
  const active = useProfileStore((s) => s.activeProfileId) // choosing another profile in the top bar shows that profile on the same page
  useEffect(() => { if (page && active && active !== page.profileId) open(page.kind, active) }, [active]) // eslint-disable-line react-hooks/exhaustive-deps
  const cards = info?.cards ?? []
  const stats = useMemo(() => ({ sites: cards.reduce((n, c) => n + c.sites, 0), own: cards.filter((c) => c.key === 'card' || c.key === 'tab').length, global: cards.filter((c) => c.key === 'global').length, none: cards.filter((c) => c.key === 'none').length }), [cards])
  if (!page) return null
  const chosen = cards.find((c) => c.id === card) ?? null
  const dashboard = page.kind === 'dashboard'
  return (
    <div className="info-page pa-root" role="dialog" aria-modal="true" aria-label={dashboard ? 'Profile dashboard' : 'Profile info'} data-testid="profile-agent-page" style={{ top }}>
      <AgentStyles />
      <main className="info-scroll">
        <div className="pa-page">
          <header className="pa-top">
            <div className="pa-grow"><div className="pa-crumb">{info?.workspace || 'Workspace'} / Profile</div><h2 data-testid="profile-agent-title">{info?.name ?? '…'}</h2></div>
            <div className="pa-switch" role="tablist" aria-label="Profile pages">
              <button type="button" role="tab" aria-selected={!dashboard} className={!dashboard ? 'on' : ''} onClick={() => open('info', page.profileId)}>Profile info</button>
              <button type="button" role="tab" aria-selected={dashboard} className={dashboard ? 'on' : ''} onClick={() => open('dashboard', page.profileId)}>Profile dashboard</button>
            </div>
            <button type="button" className="pa-x" onClick={() => useAgentPages.getState().close()}>Close</button>
          </header>
          {error ? <p role="alert" style={{ color: 'var(--pa-bad)', margin: 0 }}>{error}</p> : null}

          {!dashboard ? (
            <div className="pa-layout">
              <CardList cards={cards} selected={card} onSelect={setCard} first="Overview" search />
              <div className="pa-main">
                {chosen === null ? (
                  <>
                    <section className="pa-box" aria-label="About this profile" data-testid="profile-info">
                      <h3>About this profile</h3>
                      <p className="pa-sub" style={{ marginBottom: 0 }}>{info?.about || (info ? `${info.name} in ${info.workspace || 'this workspace'}.` : 'Loading…')}</p>
                    </section>
                    <div className="pa-facts" data-testid="profile-stats">
                      <div className="pa-fact"><b>{cards.length}</b><small>Cards</small></div>
                      <div className="pa-fact"><b>{stats.sites.toLocaleString('en-US')}</b><small>Websites followed</small></div>
                      <div className="pa-fact"><b>{stats.own}</b><small>Cards with their own key</small></div>
                      <div className="pa-fact"><b>{stats.global}</b><small>Cards on the global key</small></div>
                    </div>
                    <section className="pa-box" aria-label="Cards and keys">
                      <h3>Cards and the key each agent uses</h3>
                      <p className="pa-sub">A card's own NVIDIA NIM key is used first; the global key answers for a card that has none.{stats.none > 0 ? ` ${stats.none} card${stats.none === 1 ? ' has' : 's have'} no key at all.` : ''}</p>
                      <table className="pa-table"><thead><tr><th>Card</th><th>Websites</th><th>Key</th><th /></tr></thead>
                        <tbody>{cards.map((c) => (
                          <tr key={c.id} data-testid="info-card"><td><button type="button" className="pa-btn" style={{ border: 0, padding: 0, color: 'var(--pa-text)', fontWeight: 600 }} onClick={() => setCard(c.id)}>{c.section}</button></td><td>{c.sites || '–'}</td><td><CardKeyField card={c} onChanged={load} /></td><td style={{ textAlign: 'right' }}><button type="button" className="pa-btn" onClick={() => open('dashboard', page.profileId, c.id)}>Talk to it</button></td></tr>))}</tbody></table>
                    </section>
                  </>
                ) : (
                  <>
                    <section className="pa-box" aria-label="Card"><h3>{chosen.section}</h3><p className="pa-sub" style={{ marginBottom: 12 }}>{chosen.name}. {chosen.sites ? `It follows ${chosen.sites} websites.` : 'No websites are counted for this card.'}</p><CardKeyField card={chosen} onChanged={load} /></section>
                    <section className="pa-box" aria-label="Websites"><h3>Websites it follows{chosen.websites.length < chosen.sites ? ` (first ${chosen.websites.length})` : ''}</h3>{chosen.websites.length ? <ul className="pa-sites">{chosen.websites.map((w) => <li key={w}>{w}</li>)}</ul> : <p className="pa-empty">No websites are listed for this card.</p>}</section>
                    <div><button type="button" className="pa-btn primary" onClick={() => open('dashboard', page.profileId, chosen.id)}>Talk to this card's agent</button></div>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="pa-dash">
              <aside className="pa-box" aria-label="Agents">
                <CardList cards={cards} selected={card} onSelect={setCard} first="Profile agent (all cards)" search />
              </aside>
              <section className="pa-box pa-chatbox" aria-label={chosen ? 'Card agent' : 'Profile agent'}>
                {chosen
                  ? <ScopeAgentChat key={chosen.id} scope="card" id={chosen.id} title={`Agent of ${chosen.name}`} hint={`${chosen.sites} websites · ${KEY_WORD[chosen.key].toLowerCase()}`} suggestions={['What is new today?', 'Which sites are failing?', 'Read now']} onResult={setActivity} />
                  : <ScopeAgentChat key={page.profileId} scope="profile" id={page.profileId} title={`Agent of ${info?.name ?? 'this profile'}`} hint={`Controls the ${cards.length || ''} cards of this profile: tell it what to do and it hands the work to the card agents.`} suggestions={['What is new today?', 'Which sources are failing?', 'Summarise every card']} onResult={setActivity} />}
              </section>
              <aside className="pa-box pa-act" aria-label="Activity" data-testid="activity">
                <h3>Activity</h3>
                {activity === undefined ? <p className="pa-empty">Nothing asked yet. When you ask, the agents that did the work appear here.</p> : null}
                {activity === null ? <p className="pa-empty" role="status">Asking the agents…</p> : null}
                {activity ? flat(activity).map((s) => <div className="pa-act-item" key={`${s.scope}-${s.id}`} data-testid="activity-item"><span className={`pa-dot ${s.ok ? 'card' : 'none'}`} /><b>{s.name}</b> <small style={{ display: 'inline' }}>{s.scope} · {Math.max(0.1, Math.round(s.ms / 100) / 10)} s</small><small>{s.answer.slice(0, 160)}{s.answer.length > 160 ? '…' : ''}</small></div>) : null}
              </aside>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

/** The agents that were asked, in the order they were asked, with the ones below each one after it. */
const flat = (steps: AgentStep[]): AgentStep[] => steps.flatMap((s) => [s, ...flat(s.children ?? [])])
