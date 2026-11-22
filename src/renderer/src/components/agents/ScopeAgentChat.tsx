import React, { useEffect, useRef, useState } from 'react'
import type { AgentAnswer, AgentScope, AgentStep } from '../../../../shared/contracts/collections'
import { AgentStyles } from './AgentStyles'

interface Msg { id: number; mine: boolean; text: string; steps?: AgentStep[]; ai?: boolean }
const NONE: Msg[] = []
const kept = new Map<string, Msg[]>() // the conversation of each agent is kept while the app runs
const ICON: Record<AgentScope, string> = { card: 'C', profile: 'P', workspace: 'O' }
const KIND: Record<AgentScope, string> = { card: 'card', profile: 'profile', workspace: 'workspace' }

function Steps({ steps }: { steps: AgentStep[] }): React.JSX.Element {
  return (
    <div>{steps.map((s) => (
      <div key={`${s.scope}-${s.id}`} className="pa-step" data-testid="agent-step">
        <details>
          <summary style={{ color: s.ok ? '#a5b4fc' : '#fca5a5' }}>{KIND[s.scope]}: {s.name} · {s.ok ? 'answered' : 'no answer'} · {Math.max(1, Math.round(s.ms / 100) / 10)} s</summary>
          <div style={{ padding: '4px 0 2px' }}>{s.answer}{s.children?.length ? <Steps steps={s.children} /> : null}</div>
        </details>
      </div>
    ))}</div>
  )
}

/** A chat with the agent of one card, profile or workspace. The answer says who was asked: open "Who answered" to see each agent below and what it said. */
export function ScopeAgentChat({ scope, id, title, hint, suggestions = [], onResult }: { scope: AgentScope; id: string; title: string; hint?: string; suggestions?: string[]; /** Called with the agents that were asked (and how long each took) when an answer arrives, and with null while asking. */ onResult?: (steps: AgentStep[] | null) => void }): React.JSX.Element {
  const key = `${scope}|${id}`
  const [messages, setMessages] = useState<Msg[]>(kept.get(key) ?? NONE); const [text, setText] = useState(''); const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { setMessages(kept.get(key) ?? NONE) }, [key])
  useEffect(() => { end.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' }) }, [messages.length, busy])
  const push = (m: Omit<Msg, 'id'>): void => setMessages((list) => { const next = [...list, { ...m, id: (list.at(-1)?.id ?? 0) + 1 }]; kept.set(key, next); return next })
  const send = async (q: string): Promise<void> => {
    const message = q.trim(); if (!message || busy) return
    push({ mine: true, text: message }); setText(''); setBusy(true); onResult?.(null)
    try {
      const r = await window.api.collections.agentAsk({ scope, id, message })
      if (r.ok) { const v: AgentAnswer = r.value; onResult?.(v.steps); push({ mine: false, text: v.answer, steps: scope === 'card' ? undefined : v.steps, ai: v.ai }) } else push({ mine: false, text: `I could not answer: ${r.error}` })
    } catch (e) { push({ mine: false, text: `I could not answer: ${e instanceof Error ? e.message : String(e)}` }) } finally { setBusy(false) }
  }
  return (
    <section aria-label={title} data-testid="scope-agent-chat" className="pa-chat pa-root">
      <AgentStyles />
      <header className="pa-chat-head"><b>{title}</b>{hint ? <p className="pa-sub" style={{ margin: 0 }}>{hint}</p> : null}</header>
      <div data-testid="chat-thread" className="pa-thread">
        {messages.length === 0 ? <div className="pa-sugg">{suggestions.map((s) => <button key={s} type="button" onClick={() => void send(s)}>{s}</button>)}</div> : null}
        {messages.map((m) => (
          <div key={m.id} className={`pa-msg ${m.mine ? 'me' : 'agent'}`}>
            {!m.mine ? <div className="pa-mini" aria-hidden>{ICON[scope]}</div> : null}
            <div className="pa-bub" data-testid={m.mine ? 'msg-user' : 'msg-agent'}>
              {m.text}
              {!m.mine && m.ai !== undefined && scope !== 'card' ? <div className="pa-note">{m.ai ? 'Written with the AI from the replies below.' : 'The replies below, joined as they are (no AI key worked).'}</div> : null}
              {m.steps?.length ? <details className="pa-steps"><summary>Who answered ({m.steps.length})</summary><Steps steps={m.steps} /></details> : null}
            </div>
          </div>
        ))}
        {busy ? <div className="pa-msg agent" role="status" data-testid="agent-typing"><div className="pa-mini" aria-hidden>{ICON[scope]}</div><div className="pa-bub"><span className="pa-dots" aria-label="Asking the agents"><span /><span /><span /></span></div></div> : null}
        <div ref={end} />
      </div>
      <form className="pa-form" onSubmit={(e) => { e.preventDefault(); void send(text) }}>
        <input aria-label={`Ask ${title}`} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask, or tell it what to do…" />
        <button type="submit" className="pa-send" disabled={busy || !text.trim()}>{busy ? '…' : 'Send ➤'}</button>
      </form>
    </section>
  )
}
