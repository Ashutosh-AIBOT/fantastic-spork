import React, { useEffect, useRef, useState } from 'react'
import type { AgentAnswer, AgentScope, AgentStep } from '../../../../shared/contracts/collections'

interface Msg { id: number; mine: boolean; text: string; steps?: AgentStep[]; ai?: boolean }
const bubble = (mine: boolean): React.CSSProperties => ({ maxWidth: 'min(820px, 92%)', alignSelf: mine ? 'flex-end' : 'flex-start', padding: '10px 14px', borderRadius: mine ? '16px 16px 4px 16px' : '16px 16px 16px 4px', background: mine ? 'rgba(99,102,241,.35)' : 'rgba(255,255,255,.06)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', lineHeight: 1.5 })
const NONE: Msg[] = []
const kept = new Map<string, Msg[]>() // the conversation of each agent is kept while the app runs

function Steps({ steps, depth = 0 }: { steps: AgentStep[]; depth?: number }): React.JSX.Element {
  return (
    <ul style={{ margin: '6px 0 0', padding: 0, listStyle: 'none', display: 'grid', gap: 4, marginLeft: depth * 14 }}>
      {steps.map((s) => (
        <li key={`${s.scope}-${s.id}`} data-testid="agent-step">
          <details>
            <summary style={{ cursor: 'pointer', fontSize: 12.5, color: s.ok ? '#a5b4fc' : '#fca5a5' }}>{s.scope === 'card' ? '🎴' : s.scope === 'profile' ? '👤' : '🔭'} {s.name} · {s.ok ? 'answered' : 'no answer'} · {Math.max(1, Math.round(s.ms / 100) / 10)} s</summary>
            <div style={{ fontSize: 12.5, color: '#cbd5e1', padding: '4px 0 4px 8px' }}>{s.answer}{s.children?.length ? <Steps steps={s.children} depth={depth + 1} /> : null}</div>
          </details>
        </li>
      ))}
    </ul>
  )
}

/** A chat with the agent of one card, profile or workspace. The answer says who was asked: open "who answered" to see each agent below and what it said. */
export function ScopeAgentChat({ scope, id, title, hint, suggestions = [] }: { scope: AgentScope; id: string; title: string; hint?: string; suggestions?: string[] }): React.JSX.Element {
  const key = `${scope}|${id}`
  const [messages, setMessages] = useState<Msg[]>(kept.get(key) ?? NONE); const [text, setText] = useState(''); const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { setMessages(kept.get(key) ?? NONE) }, [key])
  useEffect(() => { end.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' }) }, [messages.length, busy])
  const push = (m: Omit<Msg, 'id'>): void => setMessages((list) => { const next = [...list, { ...m, id: (list.at(-1)?.id ?? 0) + 1 }]; kept.set(key, next); return next })
  const send = async (q: string): Promise<void> => {
    const message = q.trim(); if (!message || busy) return
    push({ mine: true, text: message }); setText(''); setBusy(true)
    try {
      const r = await window.api.collections.agentAsk({ scope, id, message })
      if (r.ok) { const v: AgentAnswer = r.value; push({ mine: false, text: v.answer, steps: scope === 'card' ? undefined : v.steps, ai: v.ai }) } else push({ mine: false, text: `I could not answer: ${r.error}` })
    } catch (e) { push({ mine: false, text: `I could not answer: ${e instanceof Error ? e.message : String(e)}` }) } finally { setBusy(false) }
  }
  return (
    <section aria-label={title} data-testid="scope-agent-chat" style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
      <header><b>{title}</b>{hint ? <div style={{ fontSize: 12.5, color: '#94a3b8' }}>{hint}</div> : null}</header>
      <div data-testid="chat-thread" style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 420, overflowY: 'auto', padding: '4px 2px' }}>
        {messages.length === 0 ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{suggestions.map((s) => <button key={s} type="button" className="cosmic-btn-secondary" style={{ width: 'auto', padding: '6px 12px', borderRadius: 999 }} onClick={() => void send(s)}>{s}</button>)}</div> : null}
        {messages.map((m) => (
          <div key={m.id} style={bubble(m.mine)} data-testid={m.mine ? 'msg-user' : 'msg-agent'}>
            {m.text}
            {!m.mine && m.ai !== undefined && scope !== 'card' ? <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 6 }}>{m.ai ? 'Written with the AI from the replies below.' : 'The replies below, joined as they are (no AI key worked).'}</div> : null}
            {m.steps?.length ? <details style={{ marginTop: 6 }}><summary style={{ cursor: 'pointer', fontSize: 12.5, color: '#a5b4fc' }}>Who answered ({m.steps.length})</summary><Steps steps={m.steps} /></details> : null}
          </div>
        ))}
        {busy ? <div style={bubble(false)} role="status" data-testid="agent-typing"><span style={{ color: '#94a3b8' }}>Asking the agents…</span></div> : null}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void send(text) }} style={{ display: 'flex', gap: 10 }}>
        <input aria-label={`Ask ${title}`} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask, or tell it what to do…" style={{ flex: 1, padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,.14)', background: 'rgba(0,0,0,.25)', color: 'inherit' }} />
        <button type="submit" className="cosmic-btn-primary" disabled={busy || !text.trim()} style={{ width: 'auto', padding: '0 20px', borderRadius: 12 }}>{busy ? '…' : 'Send ➤'}</button>
      </form>
    </section>
  )
}
