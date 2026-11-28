import React, { useCallback, useEffect, useState } from 'react'
import type { McpCardStatus } from '../../../../../shared/card-control'
import { SCOPE_TABLE } from '../../../../../shared/card-scope'
import type { CardContext } from '../../../lib/activity/capture'

const TIER: Record<McpCardStatus['tools'][number]['tier'], [string, string]> = {
  read: ['reads', 'var(--success)'], write: ['changes this card', 'var(--info)'], act: ['starts a job', 'var(--warning)'], approve: ['waits for your approval', 'var(--danger)']
}

/**
 * SMART AI → MCP & access (P14/P15): which agents can reach this card, what they may do, and how to connect one.
 * The token is never shown — only whether this card has its own, and a button to make a new one (the old stops working).
 */
export function CardMcpPage({ ctx }: { ctx: CardContext }): React.JSX.Element {
  const [s, setS] = useState<McpCardStatus | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const api = window.api?.collections
  const load = useCallback(async (): Promise<void> => {
    const r = await api?.mcpCardStatus?.({ cardId: ctx.cardId, level: ctx.level })
    if (r?.ok) { setS(r.value); setErr(null) } else if (r) setErr(r.error)
  }, [api, ctx.cardId, ctx.level])
  useEffect(() => { void load() }, [load])

  const rotate = async (): Promise<void> => {
    if (s?.tokenPresent && !window.confirm('Make a new token for this card? Agents using the old one stop working until they reconnect.')) return
    const r = await api?.mcpCardRotate?.({ cardId: ctx.cardId })
    if (r && !r.ok) setErr(r.error)
    await load()
  }
  const copy = (k: string, text: string): void => { void navigator.clipboard?.writeText(text).then(() => { setCopied(k); setTimeout(() => setCopied(null), 1500) }) }
  const scope = ctx.level !== 'app' ? SCOPE_TABLE[ctx.level] : null

  return (
    <div data-testid="card-mcp-page" style={{ padding: 22, overflow: 'auto', minHeight: 0, flex: '1 1 0%', display: 'grid', gap: 14, alignContent: 'start' }}>
      <header className="page-header">
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 3v5M15 3v5M6 8h12v4a6 6 0 0 1-12 0zM12 18v3" /></svg>
        </span>
        <div style={{ flex: '1 1 0', minWidth: 0 }}>
          <h1 style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 28px)', fontWeight: 600 }}>MCP &amp; access · {ctx.label}</h1>
          <p className="u-muted" style={{ margin: '2px 0 0', fontSize: 13 }}>Agents (Claude Code, Hermes, OpenClaw…) connected to this card can reach this card and the cards inside it — never its siblings or the cards above it. Anything that deletes waits for you in Permissions.</p>
        </div>
      </header>
      {err ? <div role="alert" className="u-bad">{err}</div> : null}
      <section className="u-card">
        <div style={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '6px 14px', fontSize: 13 }}>
          <span className="u-muted">Card id</span><code data-testid="mcp-card-id">{ctx.cardId}</code>
          <span className="u-muted">Type</span><span>{ctx.level}{scope ? ` · ${scope.card}` : ''}</span>
          <span className="u-muted">Agents may reach</span><span>{scope?.agentScope ?? '—'}</span>
          <span className="u-muted">Card token</span>
          <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span data-testid="mcp-token-state">{s?.tokenPresent ? 'present (kept in a private file, never shown)' : 'none — agents use your main token'}</span>
            <button type="button" className="u-ghost" data-testid="mcp-rotate" onClick={() => void rotate()}>{s?.tokenPresent ? 'Rotate' : 'Make one'}</button>
          </span>
        </div>
      </section>
      <section className="u-card">
        <strong>Connect an agent to this card</strong>
        <span className="u-muted" style={{ fontSize: 12 }}>Copy into the agent's settings; the app does not edit other programs' files.</span>
        {s ? (['claude', 'hermes', 'openclaw'] as const).map((k) => (
          <div key={k} style={{ display: 'grid', gap: 4 }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}><span>{k === 'claude' ? 'Claude Code (terminal)' : k === 'hermes' ? 'Hermes (config.yaml)' : 'OpenClaw (mcp config)'}</span>
              <button type="button" className="u-ghost" data-testid={`mcp-copy-${k}`} onClick={() => copy(k, s.connect[k])}>{copied === k ? 'Copied' : 'Copy'}</button></span>
            <pre data-testid={`mcp-connect-${k}`} className="u-s2 u-bd" style={{ margin: 0, padding: 10, borderRadius: 8, fontSize: 12, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{s.connect[k]}</pre>
          </div>
        )) : null}
      </section>
      <section className="u-card">
        <strong>What agents may do here ({s?.tools.length ?? 0} tools)</strong>
        <div data-testid="mcp-tools" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {s?.tools.map((t) => (
            <span key={t.name} title={`${t.title} — ${TIER[t.tier][0]}`} className="u-dyn-bd u-dyn-fg" style={{ fontSize: 11.5, padding: '2px 8px', borderRadius: 99, '--dyn-bd': `1px solid color-mix(in srgb, ${TIER[t.tier][1]} 35%, transparent)`, '--dyn-fg': TIER[t.tier][1] }}>{t.name}</span>
          ))}
        </div>
        <span className="u-muted" style={{ fontSize: 12 }}>Green reads · blue changes this card · amber starts a job · red waits for your approval.</span>
      </section>
    </div>
  )
}
