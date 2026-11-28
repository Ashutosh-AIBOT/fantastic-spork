import React, { useEffect, useRef, useState } from 'react'
import { SUGGESTIONS, useSiteChats } from './use-site-chat'

const NONE: never[] = []
const bubble = (mine: boolean): React.CSSProperties => ({ maxWidth: '92%', alignSelf: mine ? 'flex-end' : 'flex-start', padding: '9px 13px', borderRadius: mine ? '14px 14px 4px 14px' : '14px 14px 14px 4px', background: mine ? 'color-mix(in srgb, var(--accent) 28%, transparent)' : 'var(--border)', fontSize: 13, lineHeight: 1.45, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' })

/** The agent of ONE website, opened by the Split button of its tab (the page, the page and the agent, or the agent). It answers from what was scraped, tells why a read failed, and can read now, switch on or off, or set how many times a day. */
export function SiteAgent({ siteId, siteName = '' }: { projectId?: string; siteId: string; siteName?: string }): React.JSX.Element {
  const messages = useSiteChats((s) => s.bySite[siteId] ?? NONE); const add = useSiteChats((s) => s.add)
  const [text, setText] = useState(''); const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' }) }, [messages.length, busy])
  const send = async (q: string): Promise<void> => {
    const message = q.trim(); if (!message || busy) return
    add(siteId, 'user', message); setText(''); setBusy(true)
    try { const r = await window.api.websiteScrapers.ask(siteId, message); add(siteId, 'agent', r.ok ? r.value : `I could not answer: ${r.error}`) } catch (e) { add(siteId, 'agent', `I could not answer: ${e instanceof Error ? e.message : String(e)}`) } finally { setBusy(false) }
  }
  return (
    <section data-testid="site-agent" aria-label="Website agent" style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, padding: 14, background: 'var(--bg)' }}>
      <header style={{ paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
        <b style={{ fontSize: 15 }}>🤖 Agent{siteName ? ` · ${siteName}` : ''}</b> <small style={{ color: 'var(--success)' }}>● online</small>
        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Knows what was read from this website, why a read failed and when it is read next.</div>
      </header>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '12px 2px', display: 'flex', flexDirection: 'column', gap: 10 }} data-testid="site-agent-thread">
        <div style={bubble(false)} data-testid="site-agent-welcome">Hi! Ask me about this website: what is new, how it is doing, when it is read next. You can also say “read it now”, “turn it off” or “3 times a day”.</div>
        {messages.length === 0 ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{SUGGESTIONS.map((s) => <button key={s} type="button" className="cosmic-btn-secondary" onClick={() => void send(s)} style={{ fontSize: 12 }}>{s}</button>)}</div> : null}
        {messages.map((m) => <div key={m.id} style={bubble(m.from === 'user')} data-testid={m.from === 'user' ? 'site-agent-user' : 'site-agent-reply'}>{m.text}</div>)}
        {busy ? <div style={{ ...bubble(false), opacity: 0.7 }} role="status">Thinking…</div> : null}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void send(text) }} style={{ display: 'flex', gap: 8 }}>
        <input aria-label="Ask this website's agent" placeholder="Ask about this website…" value={text} onChange={(e) => setText(e.target.value)} style={{ flex: 1, minWidth: 0 }} />
        <button type="submit" disabled={busy || !text.trim()}>Send</button>
      </form>
    </section>
  )
}
