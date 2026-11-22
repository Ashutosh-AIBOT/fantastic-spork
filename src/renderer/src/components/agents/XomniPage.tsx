import React, { useCallback, useEffect, useState } from 'react'
import type { AgentAnswer, AgentInfo } from '../../../../shared/contracts/collections'
import { useAgentPages } from '../../lib/agent-pages'
import { AnswerSources } from './AnswerSources'
import { CxShell } from './CxShell'
import { RecentChats } from './RecentChats'
import { ScopeAgentChat } from './ScopeAgentChat'

/** The full AI system of the planet (Planet Xomni: all workspaces) and of a workspace (Observer Xomni), laid out like Claude: agents and earlier chats on the left, the conversation in the middle, which agents answered and what each sent on the right. */
export function XomniPage({ top }: { top: number }): React.JSX.Element | null {
  const page = useAgentPages((s) => s.xomni); const openXomni = useAgentPages((s) => s.openXomni)
  const [planet, setPlanet] = useState<AgentInfo | null>(null); const [error, setError] = useState('')
  const [session, setSession] = useState(0); const [seed, setSeed] = useState<AgentAnswer | null>(null); const [active, setActive] = useState<AgentAnswer | null>(null); const [version, setVersion] = useState(0); const [rightOpen, setRightOpen] = useState(false)
  const scope = page?.scope ?? 'planet'; const id = page?.id ?? 'earth'
  useEffect(() => { if (!page) return; void window.api.collections.agentInfo({ scope: 'planet', id: 'earth' }).then((r) => { if (r.ok) { setPlanet(r.value); setError('') } else setError(r.error) }).catch((e) => setError(String(e))) }, [page?.scope, page?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setSession((n) => n + 1); setSeed(null); setActive(null) }, [scope, id])
  const fresh = useCallback(() => { setSession((n) => n + 1); setSeed(null); setActive(null) }, [])
  if (!page) return null
  const spaces = planet?.workspaces ?? []; const current = spaces.find((w) => w.id === id)
  const openPast = (n: number): void => { void window.api.collections.agentTrace(n).then((r) => { if (r.ok) { setSeed({ ...r.value.detail, question: r.value.row.question }); setSession((x) => x + 1) } }) }
  const planetTitle = scope === 'planet' ? 'Planet Xomni' : `Observer Xomni`
  return (
    <CxShell top={top} label={planetTitle} testId="xomni-page" rightOpen={rightOpen}
      left={<>
        <div className="cx-brand"><span className="pa-mark big" aria-hidden>X</span><span>Xomni<small>{scope === 'planet' ? 'Planet' : `Observer · ${current?.name ?? ''}`}</small></span></div>
        <button type="button" className="cx-new" data-testid="new-chat" onClick={fresh}>+ New chat</button>
        <div className="cx-sec">Talk to</div>
        <div className="cx-list" data-testid="xomni-agents">
          <button type="button" className={`cx-item${scope === 'planet' ? ' on' : ''}`} data-testid="xomni-planet" onClick={() => openXomni('planet', 'earth')}><span>Planet Xomni</span><small>{spaces.length}</small></button>
          {spaces.map((w) => <button key={w.id} type="button" data-testid="xomni-workspace" className={`cx-item${scope === 'workspace' && id === w.id ? ' on' : ''}`} onClick={() => openXomni('workspace', w.id)}><span>{w.name}</span><small>{w.profiles} · {w.cards}</small></button>)}
        </div>
        <div className="cx-sec">Recents</div>
        <RecentChats scope={scope} id={id} version={version} onOpen={openPast} />
      </>}
      title={<>{scope === 'planet' ? 'Planet Xomni' : `Observer Xomni · ${current?.name ?? ''}`}<small data-testid="xomni-title">{scope === 'planet' ? `${spaces.length} workspaces, ${spaces.reduce((n, w) => n + w.profiles, 0)} profiles, ${spaces.reduce((n, w) => n + w.cards, 0)} cards` : current ? `${current.profiles} profiles, ${current.cards} cards` : ''}</small></>}
      actions={<><button type="button" className="pa-x cx-only-narrow" onClick={() => setRightOpen((v) => !v)}>{rightOpen ? 'Hide sources' : 'Sources'}</button><button type="button" className="pa-x" onClick={() => useAgentPages.getState().close()}>Close</button></>}
      right={<AnswerSources answer={active} />}>
      {error ? <p role="alert" style={{ color: 'var(--pa-bad)' }}>{error}</p> : null}
      <ScopeAgentChat key={`${scope}|${id}|${session}`} session={String(session)} seed={seed} scope={scope} id={id} title={scope === 'planet' ? 'Talk to Planet Xomni' : `Talk to the Observer of ${current?.name ?? 'this workspace'}`}
        hint={scope === 'planet' ? 'It knows every workspace. Ask about the whole planet, or about anything: it asks the Observers it belongs to, they ask their profiles, and the profiles ask their cards.' : 'It knows every profile of this workspace. Ask, or tell it what to do: it asks the profile agents and they ask their cards.'}
        suggestions={scope === 'planet' ? ['How many workspaces, profiles and cards do you control?', 'Which websites are failing and why?', 'What is new today?'] : ['Which profiles are in this workspace?', 'Which websites are failing and why?', 'What is new today?']}
        onActive={(a) => { setActive(a); if (a) { setVersion((v) => v + 1); if (window.innerWidth <= 1180 && a !== seed) setRightOpen(false) } }} />
    </CxShell>
  )
}
