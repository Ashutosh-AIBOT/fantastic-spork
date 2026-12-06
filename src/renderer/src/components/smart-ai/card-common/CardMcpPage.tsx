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
    const r = await api?.mcpCardStatus?.({ cardId: ctx.cardId, level: ctx.level, ...(ctx.cardType ? { cardType: ctx.cardType } : {}) })
    if (r?.ok) { setS(r.value); setErr(null) } else if (r) setErr(r.error)
  }, [api, ctx.cardId, ctx.level, ctx.cardType])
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
    <div data-testid="card-mcp-page" className="s-9d12884b">
      <header className="page-header">
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 3v5M15 3v5M6 8h12v4a6 6 0 0 1-12 0zM12 18v3" /></svg>
        </span>
        <div className="s-6c9f0cb1">
          <h1 className="s-febf4dca">MCP &amp; access · {ctx.label}</h1>
          <p className="u-muted s-dbbc2377">Agents (Claude Code, AGY, Hermes, OpenClaw…) connected to this card can reach this card and the cards inside it — never its siblings or the cards above it. Anything that deletes waits for you in Permissions.</p>
        </div>
      </header>
      {err ? <div role="alert" className="u-bad">{err}</div> : null}
      <section className="u-card">
        <div className="s-fec22b8a">
          <span className="u-muted">Card id</span><code data-testid="mcp-card-id">{ctx.cardId}</code>
          <span className="u-muted">Type</span><span>{ctx.level}{scope ? ` · ${scope.card}` : ''}</span>
          <span className="u-muted">Agents may reach</span><span>{scope?.agentScope ?? '—'}</span>
          <span className="u-muted">Card token</span>
          <span className="s-0da5f422">
            <span data-testid="mcp-token-state">{s?.tokenPresent ? 'present (kept in a private file, never shown)' : 'none — agents use your main token'}</span>
            <button type="button" className="u-ghost" data-testid="mcp-rotate" onClick={() => void rotate()}>{s?.tokenPresent ? 'Rotate' : 'Make one'}</button>
          </span>
        </div>
      </section>
      <section className="u-card">
        <strong>Connect an agent to this card</strong>
        <span className="u-muted s-11fcdc57">Copy into the agent's settings; the app does not edit other programs' files.</span>
        {s ? (['claude', 'agy', 'hermes', 'openclaw'] as const).map((k) => (
          <div key={k} className="s-5095f43b">
            <span className="s-d69bb3ff"><span>{k === 'claude' ? 'Claude Code (terminal)' : k === 'agy' ? 'AGY / Antigravity (terminal)' : k === 'hermes' ? 'Hermes (config.yaml)' : 'OpenClaw (mcp config)'}</span>
              <button type="button" className="u-ghost" data-testid={`mcp-copy-${k}`} onClick={() => copy(k, s.connect[k])}>{copied === k ? 'Copied' : 'Copy'}</button></span>
            <pre data-testid={`mcp-connect-${k}`} className="u-s2 u-bd s-cc47aa08">{s.connect[k]}</pre>
          </div>
        )) : null}
      </section>
      {s ? (
        <section className="u-card" data-testid="mcp-agency-engine">
          <strong>🗂️ Agency Engine — project / phase / ticket / gate tracker</strong>
          <span className="u-muted s-11fcdc57">One tracker for every project (not just this card): the same connect snippet everywhere, and Xomni already has native access to it.</span>
          {(['claude', 'agy', 'hermes', 'openclaw'] as const).map((k) => (
            <div key={`ae-${k}`} className="s-5095f43b">
              <span className="s-d69bb3ff">
                <span>{k === 'claude' ? 'Claude Code (terminal)' : k === 'agy' ? 'AGY / Antigravity (terminal)' : k === 'hermes' ? 'Hermes (config.yaml)' : 'OpenClaw (mcp config)'}</span>
                <button type="button" className="u-ghost" data-testid={`mcp-ae-copy-${k}`} onClick={() => copy(`ae-${k}`, s.agencyEngine.connect[k])}>{copied === `ae-${k}` ? 'Copied' : 'Copy'}</button>
              </span>
              <pre data-testid={`mcp-ae-connect-${k}`} className="u-s2 u-bd s-cc47aa08">{s.agencyEngine.connect[k]}</pre>
            </div>
          ))}
        </section>
      ) : null}
      {s?.hierarchyController ? (
        <section className="u-card" data-testid="mcp-hierarchy-controller">
          <strong>👑 {s.hierarchyController.label}</strong>
          <span className="u-muted s-11fcdc57">{s.hierarchyController.scopeDescription}</span>
          {(['claude', 'agy', 'hermes', 'openclaw'] as const).map((k) => (
            <div key={`hc-${k}`} className="s-5095f43b">
              <span className="s-d69bb3ff">
                <span>{k === 'claude' ? 'Claude Code (terminal)' : k === 'agy' ? 'AGY / Antigravity (terminal)' : k === 'hermes' ? 'Hermes (config.yaml)' : 'OpenClaw (mcp config)'}</span>
                <button type="button" className="u-ghost" data-testid={`mcp-hc-copy-${k}`} onClick={() => copy(`hc-${k}`, s.hierarchyController!.connect[k])}>{copied === `hc-${k}` ? 'Copied' : 'Copy'}</button>
              </span>
              <pre data-testid={`mcp-hc-connect-${k}`} className="u-s2 u-bd s-cc47aa08">{s.hierarchyController!.connect[k]}</pre>
            </div>
          ))}
        </section>
      ) : null}
      <section className="u-card">
        <strong>What agents may do here ({s?.tools.length ?? 0} tools)</strong>
        <div data-testid="mcp-tools" className="s-2bf69bb6">
          {s?.tools.map((t) => (
            <span key={t.name} title={`${t.title} — ${TIER[t.tier][0]}`} className="u-dyn-bd u-dyn-fg" style={{ fontSize: 11.5, padding: '2px 8px', borderRadius: 99, '--dyn-bd': `1px solid color-mix(in srgb, ${TIER[t.tier][1]} 35%, transparent)`, '--dyn-fg': TIER[t.tier][1] }}>{t.name}</span>
          ))}
        </div>
        <span className="u-muted s-11fcdc57">Green reads · blue changes this card · amber starts a job · red waits for your approval.</span>
      </section>
    </div>
  )
}
