import React, { useCallback, useEffect, useRef, useState } from 'react'

type Agent = 'hermes' | 'paperclip' | 'openclaw'
type Status = { agent: string; up: boolean; installed: boolean; url: string; how: string }
const NAME: Record<Agent, { name: string; icon: string; what: string }> = {
  hermes: { name: 'Hermes', icon: '🪽', what: 'Hermes Agent dashboard (config, keys, sessions)' },
  paperclip: { name: 'Paperclip', icon: '📎', what: 'Paperclip (agent company: goals, org chart, tasks)' },
  openclaw: { name: 'OpenClaw', icon: '🦞', what: 'OpenClaw gateway (chat, channels, skills)' }
}

/** The agent a tab shows (`c:preset:hermes` → hermes), or null. */
export function agentOfTab(tab: string | null | undefined): Agent | null {
  const m = /^c:preset:(hermes|paperclip|openclaw)$/.exec(tab ?? '')
  return m ? (m[1] as Agent) : null
}

/**
 * Over a Hermes / Paperclip / OpenClaw tab: while the agent's local page does not answer, the empty web view is hidden
 * and this says so, with a Start button (or how to install Paperclip). When the page answers, the real page shows.
 */
export function AgentDownGate({ tab }: { tab: string | null | undefined }): React.JSX.Element | null {
  const agent = agentOfTab(tab)
  const [s, setS] = useState<Status | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const wasDown = useRef(false)
  const check = useCallback(async () => {
    if (!agent) return
    const r = await window.api.collections.agentUiStatus?.({ agent }).catch(() => null)
    if (!r?.ok) return
    setS(r.value)
    void window.api.profiles?.setEmbedVisible?.(r.value.up)
    if (r.value.up && wasDown.current) { wasDown.current = false; setMsg(null); void window.api.profiles?.reloadCardEmbed?.() }
    if (!r.value.up) wasDown.current = true
  }, [agent])
  useEffect(() => { setS(null); setMsg(null); wasDown.current = false; if (!agent) return; void check(); const t = setInterval(() => void check(), 4000); return () => clearInterval(t) }, [agent, check])
  if (!agent || !s || s.up) return null
  const n = NAME[agent]
  return (
    <div data-testid={`agent-down-${agent}`} style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: 'var(--bg)', zIndex: 'var(--z-sticky)' }}>
      <div className="state-card" data-state="offline" style={{ width: 'min(560px, 92%)' }}>
        <div style={{ fontSize: 40 }}>{n.icon}</div>
        <strong className="state-card-title">{n.name} is {s.installed ? 'not running' : 'not installed'}</strong>
        <span className="state-card-desc">{n.what} — its page <code>{s.url}</code> does not answer yet.</span>
        {s.installed ? (
          <button type="button" className="btn btn-primary" data-testid={`agent-start-${agent}`} onClick={() => { setMsg('Starting…'); void window.api.collections.agentUiStart({ agent }).then((r) => setMsg(r.ok ? r.value : r.error)) }}>▶ Start {n.name}</button>
        ) : null}
        <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>{s.installed ? 'Or in a terminal:' : 'Install it once in a terminal:'} <code style={{ userSelect: 'all' }}>{s.how}</code></span>
        {msg && <span role="status" style={{ fontSize: 13 }}>{msg} The page opens here by itself when it is ready.</span>}
      </div>
    </div>
  )
}
