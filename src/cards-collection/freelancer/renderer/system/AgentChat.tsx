import React, { useCallback, useEffect, useRef, useState } from 'react'
import type { AgentCardInfo } from '../../../../shared/contracts/collections'
import { CardKeyField } from '../../../../renderer/src/components/agents'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import { XomniLogo } from '../../../../renderer/src/components/XomniLogo'
import { parseAnswer, SUGGESTIONS, useAgentChats } from './agent-chat-model'

const NONE: never[] = [] // one empty list for every card without a conversation (a new one each render would loop)
const bubble = (mine: boolean): React.CSSProperties => ({ maxWidth: 'min(760px, 88%)', alignSelf: mine ? 'flex-end' : 'flex-start', padding: '10px 14px', borderRadius: mine ? '16px 16px 4px 16px' : '16px 16px 16px 4px', background: mine ? 'linear-gradient(135deg,#4f46e5,#7c3aed)' : '#2b2c31', border: mine ? 'none' : '1px solid var(--border)', color: 'var(--text)', fontSize: 14, lineHeight: 1.55, display: 'grid', gap: 4 })

/** The agent of a Domain Scrapper card: a chat. It knows what the card follows (new items, failing sources, how many are read) and can read them now. Suggestions start it; Enter sends. */
export function AgentChat({ project }: { project: DashboardProject }): React.JSX.Element {
  const messages = useAgentChats((s) => s.byCard[project.id] ?? NONE); const add = useAgentChats((s) => s.add)
  const [text, setText] = useState(''); const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const [keyInfo, setKeyInfo] = useState<AgentCardInfo | null>(null)
  const loadKey = useCallback(() => { void window.api?.collections?.agentInfo?.({ scope: 'card', id: project.id }).then((r) => { if (r.ok) setKeyInfo(r.value.cards[0] ?? null) }).catch(() => undefined) }, [project.id])
  useEffect(() => { loadKey() }, [loadKey])
  useEffect(() => { end.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' }) }, [messages.length, busy])
  const send = async (q: string): Promise<void> => {
    const message = q.trim(); if (!message || busy) return
    add(project.id, 'user', message); setText(''); setBusy(true)
    try { const r = await window.api.collections.scrapingAsk({ projectId: project.id, message }); add(project.id, 'agent', r.ok ? r.value : `I could not answer: ${r.error}`) } catch (e) { add(project.id, 'agent', `I could not answer: ${e instanceof Error ? e.message : String(e)}`) } finally { setBusy(false) }
  }
  const section = project.name.split(' · ').slice(1).join(' · ') || project.name
  return (
    <section data-testid="agent-chat" aria-label="Talk to Project AI" style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 12, paddingBottom: 14, borderBottom: '1px solid var(--border)' }}>
        <XomniLogo size={46} />
        <div><b style={{ fontSize: 16 }}>Xomni</b> <small style={{ color: 'var(--success)' }}>● online</small><div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Your agent for {section} · {project.clientName}</div></div>
        {keyInfo ? <div style={{ marginLeft: 'auto' }} data-testid="card-key"><CardKeyField card={keyInfo} onChanged={loadKey} /></div> : null}
      </header>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '18px 4px', display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="chat-thread">
        <div style={{ ...bubble(false), flexDirection: 'row', display: 'flex', gap: 10, alignItems: 'flex-start' }} data-testid="agent-welcome"><XomniLogo size={30} /><span>Hi! I follow the sources of <b>{section}</b> in <b>{project.clientName}</b> for you. I can tell you what is new, which sources are failing, how many you follow, and read them now. I never open a site on my own.</span></div>
        {messages.length === 0 ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{SUGGESTIONS.map((s) => <button key={s.ask} type="button" className="cosmic-btn-secondary" style={{ width: 'auto', padding: '7px 14px', borderRadius: 999, fontSize: 13 }} data-testid="suggestion" onClick={() => void send(s.ask)}>{s.icon} {s.label}</button>)}</div> : null}
        {messages.map((m) => (
          <div key={m.id} style={bubble(m.role === 'user')} data-testid={`msg-${m.role}`}>
            {m.role === 'agent' ? <small style={{ display: 'inline-flex', gap: 6, alignItems: 'center', color: 'var(--accent-text)', fontWeight: 700 }}><XomniLogo size={18} />Xomni</small> : null}
            {m.role === 'user' ? m.text : parseAnswer(m.text).map((l, i) => l.kind === 'item' ? <div key={i} style={{ display: 'grid' }}><a href={l.url} target="_blank" rel="noreferrer noopener" style={{ color: 'var(--accent-text)', fontWeight: 600 }}>{l.title}</a><small style={{ color: 'var(--text-muted)' }}>{l.site}</small></div> : <div key={i}>{l.text}</div>)}
          </div>
        ))}
        {busy ? <div style={bubble(false)} role="status" data-testid="agent-typing"><span style={{ color: 'var(--text-muted)' }}>Xomni is looking…</span></div> : null}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void send(text) }} style={{ display: 'flex', gap: 10, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
        <input aria-label="Ask about what you follow" autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder='Ask Xomni: "what is new in physics", "which sites are failing"…' style={{ flex: 1, padding: '12px 16px', borderRadius: 14, background: '#1f2023', border: '1px solid var(--border-strong)', color: 'var(--text)', fontSize: 14 }} />
        <button type="submit" className="cosmic-btn-primary" disabled={busy || !text.trim()} style={{ width: 'auto', padding: '0 22px', borderRadius: 14 }}>{busy ? '…' : 'Send ➤'}</button>
      </form>
    </section>
  )
}
