import React, { useEffect, useRef, useState } from 'react'
import { useAgentChat } from './use-agent-chat'

const ASKS = ['How many jobs today?', 'Which jobs should I apply to?', 'Show the top 10', 'Run now', 'Details 1']

/** The Naukri agent: ask it about the saved jobs, what to apply to, today's numbers; it can run a search and set the schedule. Shown by the Split button beside the Naukri tab. */
export function NaukriAgentPanel({ projectId }: { projectId: string }): React.JSX.Element {
  const { turns, busy, send, clear } = useAgentChat(projectId)
  const [text, setText] = useState('')
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'end' }) }, [turns, busy])
  const submit = (e: React.FormEvent): void => { e.preventDefault(); void send(text); setText('') }
  return (
    <section className="nk-agent" aria-label="Naukri agent" data-testid="naukri-agent-panel">
      <header className="nk-agent-head"><span>🤖</span><div><b>Naukri Agent</b><small>Reads your saved jobs · knows your profile · you apply, it counts</small></div>{turns.length ? <button type="button" onClick={clear}>Clear</button> : null}</header>
      <div className="nk-agent-msgs">
        {turns.length === 0 ? (
          <div className="nk-agent-empty"><p>Ask me about your Naukri jobs.</p><div className="nk-asks">{ASKS.map((a) => <button key={a} type="button" onClick={() => void send(a)}>{a}</button>)}</div></div>
        ) : turns.map((t, i) => <div key={i} className={`nk-msg is-${t.role}`}>{t.text}</div>)}
        {busy ? <div className="nk-msg is-agent is-busy">Thinking…</div> : null}
        <div ref={end} />
      </div>
      <form className="nk-agent-form" onSubmit={submit}>
        <input aria-label="Ask the Naukri agent" placeholder="Ask: which jobs should I apply to?" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="nk-primary" disabled={busy || !text.trim()}>Send</button>
      </form>
    </section>
  )
}
