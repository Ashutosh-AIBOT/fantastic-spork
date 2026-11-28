import React, { useState } from 'react'
import type { AgentAnswer } from '../../../../shared/contracts/collections'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import { slugOfCard } from '../../../../shared/profile-home'
import { AnswerSources, RecentChats, ScopeAgentChat } from '../agents'
import { AgentBridgePanel } from './AgentBridgePanel'

const KEY = 'cosmic:smart-ai-panels'
const read = (): { l: boolean; r: boolean } => { try { return { l: true, r: true, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as object) } } catch { return { l: true, r: true } } }
const toggle: React.CSSProperties = { border: 0, borderRadius: 7, background: 'transparent', color: 'var(--text-muted)', width: 26, height: 26, fontSize: 18, cursor: 'pointer' }

/** Xomni of a Smart AI card: the conversation in the middle, this card's own earlier chats on the left and the sources of the answer on the right; each side minimises. Only this card's history is listed. */
export function SmartAiXomni({ project }: { project: DashboardProject }): React.JSX.Element {
  const isProfile = Boolean(slugOfCard(project.id))
  const [panels, setPanels] = useState(() => { const p = read(); return isProfile ? { ...p, r: true } : p })
  const [session, setSession] = useState(0); const [seed, setSeed] = useState<AgentAnswer | null>(null)
  const [active, setActive] = useState<AgentAnswer | null>(null); const [version, setVersion] = useState(0)
  const set = (p: Partial<{ l: boolean; r: boolean }>): void => setPanels((cur) => { const next = { ...cur, ...p }; try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* only a convenience */ } return next })
  const openPast = (n: number): void => { void window.api.collections.agentTrace(n).then((r) => { if (r.ok) { setSeed({ ...r.value.detail, question: r.value.row.question }); setSession((x) => x + 1) } }) }
  return (
    <section className="ws-content is-bare" aria-label="Xomni" data-testid="smart-ai-xomni" style={{ flex: '1 1 0%', minHeight: 0, display: 'grid', gridTemplateColumns: `${panels.l ? '250px' : '40px'} minmax(0, 1fr) ${panels.r ? '320px' : '40px'}`, height: '100%' }}>
      <aside aria-label="This card's chats" data-testid="smart-ai-left" style={{ borderRight: '1px solid var(--border)', padding: 8, overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <button type="button" style={toggle} aria-label={panels.l ? 'Minimise the chats' : 'Open the chats'} data-testid="toggle-left" onClick={() => set({ l: !panels.l })}>{panels.l ? '‹' : '›'}</button>
        {panels.l ? <><button type="button" className="cosmic-btn-secondary" data-testid="new-chat" style={{ margin: '6px 0 10px' }} onClick={() => { setSession((n) => n + 1); setSeed(null); setActive(null) }}>+ New chat</button><div className="cx-sec" style={{ fontSize: 12, color: 'var(--text-muted)', margin: '4px 4px' }}>This card's chats</div><RecentChats scope="card" id={project.id} version={version} onOpen={openPast} /></> : null}
      </aside>
      <div style={{ minWidth: 0, minHeight: 0, height: '100%' }}>
        <ScopeAgentChat key={`${project.id}|${session}`} session={String(session)} seed={seed} scope="card" id={project.id} title="Xomni" hint="Ask about this laptop and the agents on it." suggestions={['How is my laptop doing?', 'Which agents are running?', 'Is anything failing?']} onActive={(a) => { setActive(a); if (a) setVersion((v) => v + 1) }} />
      </div>
      <aside aria-label="Sources" data-testid="smart-ai-right" style={{ borderLeft: '1px solid var(--border)', padding: 8, overflow: 'auto', minHeight: 0, display: 'flex', flexDirection: 'column', alignItems: panels.r ? 'stretch' : 'center' }}>
        <button type="button" style={toggle} aria-label={panels.r ? 'Minimise the sources' : 'Open the sources'} data-testid="toggle-right" onClick={() => set({ r: !panels.r })}>{panels.r ? '›' : '‹'}</button>
        {!panels.r ? (
          <button type="button" onClick={() => set({ r: true })} title="Open A2A Bridge & Sources" style={{ border: 0, background: 'color-mix(in srgb, var(--info) 12%, transparent)', color: 'var(--info)', fontSize: 10, fontWeight: 600, borderRadius: 6, padding: '6px 3px', cursor: 'pointer', writingMode: 'vertical-rl', textOrientation: 'mixed', marginTop: 10, letterSpacing: '0.05em' }}>
            ‹ BRIDGE
          </button>
        ) : null}
        {panels.r ? (
          <>
            <AgentBridgePanel project={project} />
            <AnswerSources answer={active} />
          </>
        ) : null}
      </aside>
    </section>
  )
}
