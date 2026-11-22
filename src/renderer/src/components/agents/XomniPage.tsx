import React, { useCallback, useEffect, useState } from 'react'
import type { AgentInfo, AgentStep, AgentTraceRow } from '../../../../shared/contracts/collections'
import { useAgentPages } from '../../lib/agent-pages'
import { AgentStyles } from './AgentStyles'
import { ScopeAgentChat } from './ScopeAgentChat'

const ago = (t: number): string => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago` }

/** The full AI system of the planet (Planet Xomni: all workspaces) and of a workspace (Observer Xomni): pick who to talk to on the left, chat in the middle, and see what the agents did and the earlier questions on the right. */
export function XomniPage({ top }: { top: number }): React.JSX.Element | null {
  const page = useAgentPages((s) => s.xomni); const openXomni = useAgentPages((s) => s.openXomni)
  const [planet, setPlanet] = useState<AgentInfo | null>(null); const [info, setInfo] = useState<AgentInfo | null>(null); const [past, setPast] = useState<AgentTraceRow[]>([]); const [activity, setActivity] = useState<AgentStep[] | null | undefined>(undefined); const [error, setError] = useState('')
  const scope = page?.scope ?? 'planet'; const id = page?.id ?? 'earth'
  useEffect(() => { if (!page) return; void window.api.collections.agentInfo({ scope: 'planet', id: 'earth' }).then((r) => { if (r.ok) { setPlanet(r.value); setError('') } else setError(r.error) }).catch((e) => setError(String(e))) }, [page?.scope, page?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const load = useCallback(() => { if (!page) return; void window.api.collections.agentInfo({ scope, id }).then((r) => { if (r.ok) setInfo(r.value) }); void window.api.collections.agentTraces({ scope, id }).then((r) => { if (r.ok) setPast(r.value) }) }, [page, scope, id])
  useEffect(() => { setInfo(null); setActivity(undefined); load() }, [load])
  if (!page) return null
  const history = info?.history ?? []
  const openPast = (n: number): void => { void window.api.collections.agentTrace(n).then((r) => { if (r.ok) useAgentPages.getState().openTrace({ ...r.value.detail, question: r.value.row.question }) }) }
  const total = planet?.workspaces ?? []
  return (
    <div className="info-page pa-root" role="dialog" aria-modal="true" aria-label={scope === 'planet' ? 'Planet Xomni' : 'Observer Xomni'} data-testid="xomni-page" style={{ top }}>
      <AgentStyles />
      <main className="info-scroll">
        <div className="pa-page">
          <header className="pa-top">
            <div className="pa-grow"><div className="pa-crumb">{scope === 'planet' ? 'Planet' : `Observer · ${info?.name ?? ''}`}</div><h2 data-testid="xomni-title">{scope === 'planet' ? 'Planet Xomni' : 'Observer Xomni'}</h2></div>
            <button type="button" className="pa-x" onClick={() => useAgentPages.getState().close()}>Close</button>
          </header>
          {error ? <p role="alert" style={{ color: 'var(--pa-bad)', margin: 0 }}>{error}</p> : null}
          <div className="pa-dash">
            <aside className="pa-box" aria-label="Agents">
              <nav className="pa-side"><h3>Planet</h3>
                <button type="button" className={`pa-nav${scope === 'planet' ? ' on' : ''}`} data-testid="xomni-planet" onClick={() => openXomni('planet', 'earth')}><span>Planet Xomni</span><small>{total.length} workspaces</small></button>
                <h3 style={{ marginTop: 14 }}>Workspaces ({total.length})</h3>
                <div style={{ display: 'grid', gap: 2, maxHeight: 420, overflow: 'auto' }}>{total.map((w) => <button key={w.id} type="button" data-testid="xomni-workspace" className={`pa-nav${scope === 'workspace' && id === w.id ? ' on' : ''}`} onClick={() => openXomni('workspace', w.id)}><span>{w.name}</span><small>{w.profiles} · {w.cards}</small></button>)}</div>
                {total.length ? <p className="pa-empty" style={{ marginTop: 8, fontSize: 12 }}>Profiles · cards under each workspace.</p> : null}
              </nav>
            </aside>
            <section className="pa-box pa-chatbox" aria-label="Chat">
              <ScopeAgentChat key={`${scope}|${id}`} scope={scope} id={id} title={scope === 'planet' ? 'Talk to Planet Xomni' : `Talk to the Observer of ${info?.name ?? 'this workspace'}`}
                hint={scope === 'planet' ? 'It knows every workspace. Ask about the whole planet, or about anything: it asks the Observers it belongs to, they ask their profiles, and the profiles ask their cards.' : 'It knows every profile of this workspace. Ask, or tell it what to do: it asks the profile agents and they ask their cards.'}
                suggestions={scope === 'planet' ? ['How many workspaces, profiles and cards do you control?', 'Which websites are failing and why?', 'What is new today?'] : ['Which profiles are in this workspace?', 'Which websites are failing and why?', 'What is new today?']} onResult={(s) => { setActivity(s); if (s) load() }} />
            </section>
            <aside className="pa-box pa-act" aria-label="Memory" data-testid="xomni-memory">
              <h3>Connected</h3>
              <p className="pa-sub" style={{ marginBottom: 10 }}>{info ? (scope === 'planet' ? `${total.length} workspaces, ${total.reduce((n, w) => n + w.profiles, 0)} profiles, ${total.reduce((n, w) => n + w.cards, 0)} cards` : `${info.profiles.length} profiles, ${info.cards.length} cards`) : 'Loading…'}</p>
              <h3>Earlier questions</h3>
              {past.length === 0 ? <p className="pa-empty">Nothing asked yet. Every answer is saved here with how it was made.</p> : <div className="pa-hist">{past.slice(0, 12).map((t) => <button key={t.n} type="button" data-testid="past-question" onClick={() => openPast(t.n)}>{t.question}<small>{ago(t.at)} · show information</small></button>)}</div>}
              {history.length > 1 ? <><h3 style={{ marginTop: 14 }}>Size, day by day</h3><table className="pa-table"><tbody>{history.slice(-5).map((h) => <tr key={String(h.day)}><td>{String(h.day).slice(5)}</td><td>{Object.entries(h).filter(([k]) => k !== 'day').map(([k, v]) => `${v} ${k}`).join(' · ')}</td></tr>)}</tbody></table></> : null}
              {activity === null ? <p className="pa-empty" role="status" style={{ marginTop: 10 }}>Asking the agents…</p> : null}
            </aside>
          </div>
        </div>
      </main>
    </div>
  )
}
