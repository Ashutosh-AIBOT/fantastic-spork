import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { newConvId } from '../../lib/chats/conversations'
import { readMode, saveMode, type ChatMode } from '../../lib/chats/chat-mode'
import { ModeSwitch } from './ModeSwitch'
import type { AgentAnswer, AgentCardInfo, AgentInfo } from '../../../../shared/contracts/collections'
import { useProfileStore } from '../../hooks/useProfiles'
import { useAgentPages } from '../../lib/agent-pages'
import { AgentStyles } from './AgentStyles'
import { CardKeyField } from './CardKeyField'
import { AnswerSources } from './AnswerSources'
import { CxShell } from './CxShell'
import { RecentChats } from './RecentChats'
import { engineSeed } from './engine-chat'
import { ScopeAgentChat } from './ScopeAgentChat'

const KEY_WORD = { card: 'Own key', tab: 'Tab key', global: 'Global key', none: 'No key' } as const

/** Left list shared by both pages: the profile itself, then each card, one by one. */
function CardList({ cards, selected, onSelect, first, search }: { cards: AgentCardInfo[]; selected: string | null; onSelect: (id: string | null) => void; first: string; search: boolean }): React.JSX.Element {
  const [q, setQ] = useState(''); const shown = cards.filter((c) => !q.trim() || c.name.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <nav className="pa-side" aria-label="Cards">
      <h3>Profile</h3>
      <button type="button" className={`pa-nav${selected === null ? ' on' : ''}`} onClick={() => onSelect(null)} data-testid="nav-profile"><span>{first}</span></button>
      <h3 className="s-dffc4db2">Cards ({cards.length})</h3>
      {search && cards.length > 8 ? <input className="pa-search" aria-label="Find a card" placeholder="Find a card" value={q} onChange={(e) => setQ(e.target.value)} /> : null}
      <div className="s-bc301348">
        {shown.map((c) => <button key={c.id} type="button" data-testid="dash-card" className={`pa-nav${selected === c.id ? ' on' : ''}`} onClick={() => onSelect(selected === c.id ? null : c.id)}><span><span className={`pa-dot ${c.key}`} />{c.section}</span><small>{c.sites || ''}</small></button>)}
      </div>
    </nav>
  )
}

/** Profile info (the profile, then each card one by one with its websites and key) and Profile dashboard (the control room: the agents on the left, the conversation in the middle, what the agents just did on the right). */
export function ProfileAgentPage({ top }: { top: number }): React.JSX.Element | null {
  const page = useAgentPages((s) => s.page); const open = useAgentPages((s) => s.open)
  const [info, setInfo] = useState<AgentInfo | null>(null); const [error, setError] = useState(''); const [card, setCard] = useState<string | null>(null)
  const [session, setSession] = useState<string>(() => newConvId()); const [, bumpMode] = useState(0); const [seed, setSeed] = useState<AgentAnswer | null>(null); const [answerNow, setAnswerNow] = useState<AgentAnswer | null>(null); const [version, setVersion] = useState(0); const [rightOpen, setRightOpen] = useState(false)
  const load = useCallback(() => { if (!page) return; void window.api.collections.agentInfo({ scope: 'profile', id: page.profileId }).then((r) => { if (r.ok) { setInfo(r.value); setError('') } else setError(r.error) }).catch((e) => setError(String(e))) }, [page?.profileId]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setInfo(null); setSeed(null); setAnswerNow(null); setSession(newConvId()); load() }, [load])
  useEffect(() => { setCard(page?.cardId ?? null) }, [page?.profileId, page?.cardId])
  const active = useProfileStore((s) => s.activeProfileId) // choosing another profile in the top bar shows that profile on the same page
  useEffect(() => { if (page && active && active !== page.profileId) open(page.kind, active) }, [active]) // eslint-disable-line react-hooks/exhaustive-deps
  const cards = info?.cards ?? []
  const stats = useMemo(() => ({ sites: cards.reduce((n, c) => n + c.sites, 0), own: cards.filter((c) => c.key === 'card' || c.key === 'tab').length, global: cards.filter((c) => c.key === 'global').length, none: cards.filter((c) => c.key === 'none').length }), [cards])
  if (!page) return null
  const chosen = cards.find((c) => c.id === card) ?? null
  const dashboard = page.kind === 'dashboard'
  const switcher = (
    <div className="pa-switch" role="tablist" aria-label="Profile pages">
      <button type="button" role="tab" aria-selected={!dashboard} className={!dashboard ? 'on' : ''} onClick={() => open('info', page.profileId)}>Profile info</button>
      <button type="button" role="tab" aria-selected={dashboard} className={dashboard ? 'on' : ''} onClick={() => open('dashboard', page.profileId)}>Profile dashboard</button>
    </div>)
  if (dashboard) {
    const scope = chosen ? 'card' : 'profile'; const id = chosen ? chosen.id : page.profileId
    const mode = readMode(id); const setMode = (m: ChatMode): void => { saveMode(id, m); bumpMode((n) => n + 1) } // remembered per agent (profile or card)
    const fresh = (): void => { setSession(newConvId()); setSeed(null); setAnswerNow(null) }
    const openPast = (n: number): void => { void window.api.collections.agentTrace(n).then((r) => { if (r.ok) { setSeed({ ...r.value.detail, question: r.value.row.question }); setSession(newConvId()) } }) }
    return (
      <CxShell top={top} label="Profile dashboard" testId="profile-agent-page" rightOpen={rightOpen}
        left={<>
          <div className="cx-brand"><span className="pa-mark big" aria-hidden>{chosen ? 'C' : 'P'}</span><span>Xomni · {info?.name ?? '…'}<small><span className="pa-code">{chosen?.code ?? info?.code ?? ''}</span>{info?.workspace || 'Profile'}{chosen ? ` › ${chosen.section}` : ' › profile agent'}</small></span></div>
          <ModeSwitch mode={mode} onChange={(m) => { setMode(m); setSession(newConvId()); setSeed(null); setAnswerNow(null) }} />
          <button type="button" className="cx-new" data-testid="new-chat" onClick={fresh}>+ New chat</button>
          <div className="cx-sec">Talk to</div>
          <div className="cx-list">
            <button type="button" className={`cx-item${chosen ? '' : ' on'}`} data-testid="nav-profile" onClick={() => { setCard(null); fresh() }}><span><span className="pa-code">{info?.code ?? ''}</span>Profile agent (all cards)</span><small>{cards.length}</small></button>
            {cards.map((c) => <button key={c.id} type="button" data-testid="dash-card" className={`cx-item${card === c.id ? ' on' : ''}`} onClick={() => { setCard(card === c.id ? null : c.id); setSession(newConvId()); setSeed(null); setAnswerNow(null) }}><span><span className={`pa-dot ${c.key}`} /><span className="pa-code">{c.code ?? ''}</span>{c.section}</span><small>{c.sites || ''}</small></button>)}
          </div>
          <div className="cx-sec">Recents</div>
          <RecentChats scope={scope} id={id} version={version} onOpen={openPast} activeConv={session} onPickConv={(c) => { setSeed(null); setAnswerNow(null); setSession(c) }} onOpenTurn={(t) => { setSeed(engineSeed(t)); setSession(newConvId()) }} />
        </>}
        title={<span data-testid="profile-agent-title">{info?.workspace ? `${info.workspace} › ` : ''}{info?.name ?? '…'}{chosen ? <small>{chosen.section}</small> : <small>all {cards.length} cards</small>}</span>}
        actions={<>{switcher}<button type="button" className="pa-x cx-only-narrow" onClick={() => setRightOpen((v) => !v)}>{rightOpen ? 'Hide sources' : 'Sources'}</button><button type="button" className="pa-x" onClick={() => useAgentPages.getState().close()}>Close</button></>}
        right={<AnswerSources answer={answerNow} />}>
        {error ? <p role="alert" className="u-dyn-fg s-f91da3b8">{error}</p> : null}
        <section aria-label={chosen ? 'Card agent' : 'Profile agent'} className="s-ddf581b9">
          <ScopeAgentChat key={`${scope}|${id}|${session}`} session={session} mode={mode} onMode={setMode} seed={seed} scope={scope} id={id} title={chosen ? `Agent of ${chosen.name}` : `Agent of ${info?.name ?? 'this profile'}`}
            hint={chosen ? `${chosen.sites} websites · ${KEY_WORD[chosen.key].toLowerCase()}` : `Controls the ${cards.length || ''} cards of this profile: tell it what to do and it hands the work to the card agents.`}
            suggestions={chosen ? ['What is new today?', 'Which sites are failing?', 'Read now'] : ['What is new today?', 'Which sources are failing?', 'Summarise every card']}
            onActive={(a) => { setAnswerNow(a); if (a) setVersion((v) => v + 1) }} />
        </section>
      </CxShell>
    )
  }
  return (
    <div className="info-page pa-root" role="dialog" aria-modal="true" aria-label={dashboard ? 'Profile dashboard' : 'Profile info'} data-testid="profile-agent-page" style={{ top }}>
      <AgentStyles />
      <main className="info-scroll">
        <div className="pa-page">
          <header className="pa-top">
            <div className="pa-grow"><div className="pa-crumb">{info?.workspace || 'Workspace'} / Profile</div><h2 data-testid="profile-agent-title">{info?.name ?? '…'}</h2></div>
            {switcher}
            <button type="button" className="pa-x" onClick={() => useAgentPages.getState().close()}>Close</button>
          </header>
          {error ? <p role="alert" className="u-dyn-fg s-ed8fadcb">{error}</p> : null}

          {!dashboard ? (
            <div className="pa-layout">
              <CardList cards={cards} selected={card} onSelect={setCard} first="Overview" search />
              <div className="pa-main">
                {chosen === null ? (
                  <>
                    <section className="pa-box" aria-label="About this profile" data-testid="profile-info">
                      <h3>About this profile</h3>
                      <p className="pa-sub s-50435ff2">{info?.about || (info ? `${info.name} in ${info.workspace || 'this workspace'}.` : 'Loading…')}</p>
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
                          <tr key={c.id} data-testid="info-card"><td><button type="button" className="pa-btn u-bd-0 u-dyn-fg s-ecc65b49" onClick={() => setCard(c.id)}>{c.section}</button></td><td>{c.sites || '–'}</td><td><CardKeyField card={c} onChanged={load} /></td><td className="s-30489cbd"><button type="button" className="pa-btn" onClick={() => open('dashboard', page.profileId, c.id)}>Talk to it</button></td></tr>))}</tbody></table>
                    </section>
                  </>
                ) : (
                  <>
                    <section className="pa-box" aria-label="Card"><h3>{chosen.section}</h3><p className="pa-sub s-5beb8fbe">{chosen.name}. {chosen.sites ? `It follows ${chosen.sites} websites.` : 'No websites are counted for this card.'}</p><CardKeyField card={chosen} onChanged={load} /></section>
                    <section className="pa-box" aria-label="Websites"><h3>Websites it follows{chosen.websites.length < chosen.sites ? ` (first ${chosen.websites.length})` : ''}</h3>{chosen.websites.length ? <ul className="pa-sites">{chosen.websites.map((w) => <li key={w}>{w}</li>)}</ul> : <p className="pa-empty">No websites are listed for this card.</p>}</section>
                    <div><button type="button" className="pa-btn primary" onClick={() => open('dashboard', page.profileId, chosen.id)}>Talk to this card's agent</button></div>
                  </>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  )
}

