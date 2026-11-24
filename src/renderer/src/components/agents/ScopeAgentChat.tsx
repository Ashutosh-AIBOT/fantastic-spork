import React, { useEffect, useRef, useState } from 'react'
import type { AgentAnswer, AgentScope, AgentStep } from '../../../../shared/contracts/collections'
import { useAgentPages } from '../../lib/agent-pages'
import { AgentStyles } from './AgentStyles'
import { FormattedAnswer } from './FormattedAnswer'
import { ToolCalls } from './ToolCalls'

interface Msg { id: number; mine: boolean; text: string; ai?: boolean | string; answer?: AgentAnswer }
const NONE: Msg[] = []
const kept = new Map<string, Msg[]>() // the conversation of each agent is kept while the app runs
const MARK: Record<AgentScope, string> = { card: 'C', profile: 'P', workspace: 'O', planet: 'X' }

/** A chat with the agent of one card, profile, workspace or the planet, laid out like Claude: a centred column, your messages in soft bubbles, the agent's answers as plain text with its mark, one rounded composer (Enter sends, Shift+Enter is a new line). */
export function ScopeAgentChat({ scope, id, title, hint, suggestions = [], onResult, session = '0', seed, onActive }: { scope: AgentScope; id: string; title: string; hint?: string; suggestions?: string[]; /** Called with the agents that were asked when an answer arrives, and with null while asking. */ onResult?: (steps: AgentStep[] | null) => void; /** One conversation of this agent (a new chat has a new one). */ session?: string; /** An earlier answer to start the conversation with. */ seed?: AgentAnswer | null; /** The answer you are looking at (the newest, or the one you click), for the sidebar on the right. */ onActive?: (a: AgentAnswer | null) => void }): React.JSX.Element {
  const key = `${scope}|${id}|${session}`
  const seeded = (): Msg[] => (seed ? [{ id: 1, mine: true, text: seed.question ?? '' }, { id: 2, mine: false, text: seed.answer, ai: seed.ai, answer: seed }] : NONE)
  const [messages, setMessages] = useState<Msg[]>(kept.get(key) ?? seeded()); const [text, setText] = useState(''); const [busy, setBusy] = useState(false)
  const [engine, setEngine] = useState<'xomni' | 'openclaw' | 'hermes'>('xomni')
  const end = useRef<HTMLDivElement>(null); const box = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { const m = kept.get(key) ?? seeded(); setMessages(m); onActive?.(m.findLast((x) => x.answer)?.answer ?? null) }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { end.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' }) }, [messages.length, busy])
  useEffect(() => { const t = box.current; if (!t) return; t.style.height = 'auto'; t.style.height = `${Math.min(t.scrollHeight, 180)}px` }, [text])
  const push = (m: Omit<Msg, 'id'>): void => setMessages((list) => { const next = [...list, { ...m, id: (list.at(-1)?.id ?? 0) + 1 }]; kept.set(key, next); return next })
  const send = async (q: string): Promise<void> => {
    const message = q.trim(); if (!message || busy) return
    push({ mine: true, text: message }); setText(''); setBusy(true); onResult?.(null)
    try {
      if (engine === 'openclaw' || engine === 'hermes') {
        const r = await window.api.collections.agentBridgeAskEngine({ engine, message })
        if (r.ok) { push({ mine: false, text: r.value, ai: engine }) } else { push({ mine: false, text: `[${engine}] Error: ${r.error}` }) }
      } else {
        const r = await window.api.collections.agentAsk({ scope, id, message })
        if (r.ok) { const v: AgentAnswer = r.value; onResult?.(v.steps); onActive?.(v); push({ mine: false, text: v.answer, ai: v.ai, answer: v }) } else { onResult?.([]); push({ mine: false, text: `I could not answer: ${r.error}` }) }
      }
    } catch (e) { onResult?.([]); push({ mine: false, text: `I could not answer: ${e instanceof Error ? e.message : String(e)}` }) } finally { setBusy(false) }
  }
  const empty = messages.length === 0 && !busy
  const switcher = scope === 'card' ? (
    <div style={{ display: 'flex', gap: 6, margin: '4px 0 8px', fontSize: 11, alignItems: 'center' }}>
      <span style={{ color: '#64748b', fontSize: 10, fontWeight: 600 }}>Engine:</span>
      {(['xomni', 'openclaw', 'hermes'] as const).map((eng) => (
        <button
          key={eng}
          type="button"
          onClick={() => setEngine(eng)}
          style={{
            border: 0,
            borderRadius: 99,
            padding: '2px 8px',
            fontSize: 10,
            fontWeight: 600,
            cursor: 'pointer',
            background: engine === eng ? 'rgba(56,189,248,0.2)' : 'rgba(255,255,255,0.06)',
            color: engine === eng ? '#38bdf8' : '#94a3b8'
          }}
        >
          {eng === 'xomni' ? '⚡ Xomni' : eng === 'openclaw' ? '🦞 OpenClaw' : '☤ Hermes'}
        </button>
      ))}
    </div>
  ) : null
  const composer = (
    <form className="pa-composer" onSubmit={(e) => { e.preventDefault(); void send(text) }}>
      <textarea ref={box} rows={1} aria-label={`Ask ${title}`} value={text} placeholder={empty ? `Ask ${engine === 'xomni' ? title : engine}…` : 'Reply…'} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(text) } }} />
      <button type="submit" className="pa-send" aria-label="Send" disabled={busy || !text.trim()}><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden><path d="M10 16V4m0 0L5 9m5-5 5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
    </form>
  )
  return (
    <section aria-label={title} data-testid="scope-agent-chat" className="pa-chat pa-root">
      <AgentStyles />
      {empty ? (
        <div className="pa-hello">
          <div className="pa-mark big" aria-hidden>{engine === 'openclaw' ? '🦞' : engine === 'hermes' ? '☤' : MARK[scope]}</div>
          <h3>{title}</h3>{hint ? <p>{hint}</p> : null}
          {switcher}
          {composer}
          <div className="pa-sugg">{suggestions.map((s) => <button key={s} type="button" onClick={() => void send(s)}>{s}</button>)}</div>
        </div>
      ) : (
        <>
          <div data-testid="chat-thread" className="pa-thread">
            {messages.map((m) => m.mine
              ? <div key={m.id} className="pa-row me"><div className="pa-bub" data-testid="msg-user">{m.text}</div></div>
              : (
                <div key={m.id} className="pa-row agent">
                  <span className="pa-mark" aria-hidden>{m.ai === 'openclaw' ? '🦞' : m.ai === 'hermes' ? '☤' : MARK[scope]}</span>
                  <div className="pa-reply" data-testid="msg-agent" onClick={() => m.answer && onActive?.(m.answer)}>
                    {m.answer ? <ToolCalls answer={m.answer} /> : null}
                    <FormattedAnswer text={m.text} />
                    <div className="pa-actions">
                      {m.answer?.traceId !== undefined ? <button type="button" className="pa-info-btn" data-testid="show-information" onClick={() => useAgentPages.getState().openTrace(m.answer!)}>Show information</button> : null}
                      <button type="button" className="pa-info-btn" onClick={() => void navigator.clipboard?.writeText(m.text)}>Copy</button>
                      {m.ai === false && scope !== 'card' ? <span className="pa-note">Joined from the agents' replies (no AI key worked)</span> : null}
                    </div>
                  </div>
                </div>))}
            {busy ? <div className="pa-row agent" role="status" data-testid="agent-typing"><span className="pa-mark" aria-hidden>{engine === 'openclaw' ? '🦞' : engine === 'hermes' ? '☤' : MARK[scope]}</span><div className="pa-reply"><span className="pa-dots" aria-label="Asking the agents"><span /><span /><span /></span></div></div> : null}
            <div ref={end} />
          </div>
          <div className="pa-dock">
            {switcher}
            {composer}
          </div>
        </>
      )}
    </section>
  )
}
