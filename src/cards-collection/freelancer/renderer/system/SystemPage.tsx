import React, { useState } from 'react'
import { SYSTEM_USERS, type SystemCardInfo } from '../../../../shared/system'
import { SystemCardPage } from './SystemCardPage'
import { useSystemTree } from './use-system'

/**
 * System: the users the system made itself (nobody creates or removes them). Domains-Lord has a workspace for each group of domains (and Trending);
 * a workspace shows its cards, one for every section of every domain. World Leaders comes later.
 */
export interface SystemPick { ws: number; card: SystemCardInfo | null; setWs: (i: number) => void; setCard: (c: SystemCardInfo | null) => void }

export function SystemPage({ pick }: { pick?: SystemPick } = {}): React.JSX.Element {
  const { tree, error } = useSystemTree()
  const [ws0, setWs0] = useState(0)
  const [card0, setCard0] = useState<SystemCardInfo | null>(null)
  const ws = pick?.ws ?? ws0; const card = pick ? pick.card : card0
  const setWs = pick?.setWs ?? setWs0; const setCard = pick?.setCard ?? setCard0
  const user = SYSTEM_USERS[0]
  const w = tree?.workspaces[ws]
  const byDomain = new Map<string, SystemCardInfo[]>()
  for (const c of w?.cards ?? []) byDomain.set(c.domainName, [...(byDomain.get(c.domainName) ?? []), c])
  return (
    <section className="powers-page" data-testid="system-page" aria-label="System">
      <header>
        <h3 style={{ margin: 0 }}>{user.icon} {user.name} <span className="powers-pill">System</span></h3>
        <p className="powers-hint">{user.about}</p>
        <p className="powers-hint">Also in the system: {SYSTEM_USERS.slice(1).map((u) => `${u.icon} ${u.name} (coming soon)`).join(', ')}.</p>
      </header>
      {error ? <div className="powers-error" role="alert">{error}</div> : null}
      {!tree && !error ? <p className="powers-empty" role="status">Loading…</p> : null}
      {tree ? (
        <div className="powers-layout">
          <nav className="powers-groups" aria-label="Workspaces">
            <ul className="powers-tree-list">
              {tree.workspaces.map((x, i) => (
                <li key={x.id}><button type="button" className={`powers-node-name${i === ws ? ' is-active' : ''}`} aria-current={i === ws} data-testid={`workspace-${x.group}`} onClick={() => { setWs(i); setCard(null) }}>
                  <span aria-hidden>🏢</span><span className="powers-group-title">{x.name}</span><span className="powers-count">{x.cards.length}</span></button></li>
              ))}
            </ul>
          </nav>
          <div className="powers-body">
            {card ? <SystemCardPage card={card} onBack={() => setCard(null)} /> : w ? (
              <div data-testid="workspace-cards">
                <h5>🏢 {w.name}</h5><p className="powers-hint">{w.cards.length} cards in this workspace</p>
                {[...byDomain].map(([domain, cards]) => (
                  <div key={domain}><h6 className="powers-inside">{domain} <span className="powers-count">{cards.length}</span></h6>
                    <ul className="powers-list">{cards.map((c) => (
                      <li key={c.id} className="powers-row" data-testid={`card-${c.id}`}>
                        <span className="powers-icon" aria-hidden>🗂️</span>
                        <span className="powers-name"><button type="button" className="powers-open" onClick={() => setCard(c)}><b>{c.section}</b> ▸</button><small className="powers-reason">{domain}</small></span>
                        <span className="powers-count">{c.sites} websites</span><span />
                      </li>))}</ul></div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  )
}
