import React, { useEffect, useState } from 'react'
import type { CardToolInfo } from '../../../../../shared/card-control'
import { card, muted } from './ui'

type Tier = 'read' | 'change' | 'approval'
const tierOf = (t: CardToolInfo): Tier => (t.annotations.readOnlyHint ? 'read' : t.annotations.destructiveHint ? 'approval' : 'change')
const TIERS: ReadonlyArray<{ id: Tier; title: string; blurb: string }> = [
  { id: 'read', title: '👁️ Read — runs at once', blurb: 'Reads the card, its project cards, logs and the laptop.' },
  { id: 'change', title: '✏️ Change & run — runs at once, logged', blurb: 'Edits the card’s data and starts scans, syncs and safe cleanups.' },
  { id: 'approval', title: '🔐 Needs your approval', blurb: 'Deletes or promotes something; waits in Approvals.' }
]
const SCRIPT = 'scripts/cosmic-card-mcp.mjs'

/** What agents can do with this card over MCP, and how to connect one. */
export function AgentAccessPage({ personId }: { personId: string }): React.JSX.Element {
  const [tools, setTools] = useState<CardToolInfo[]>([])
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    const fn = window.api?.collections?.cardControlTools
    if (typeof fn !== 'function') return
    void fn().then((res) => { if (res.ok) setTools(res.value); else setErr(res.error) })
  }, [])

  const connect = (agent: string): string => `node ${SCRIPT} ${personId} --agent ${agent}`

  return (
    <div data-testid="agent-access-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 16 }}>
      <header>
        <h1 style={{ margin: 0, fontSize: 'clamp(24px, 3vw, 34px)', fontWeight: 800 }}>🔌 Agent Access</h1>
        <p style={{ margin: '4px 0 0', color: muted }}>{tools.length} tools agents can use on this card over MCP. Every call is written to this card’s log.</p>
      </header>
      {err ? <div role="alert" style={{ color: 'var(--danger)' }}>{err}</div> : null}
      <section style={card}>
        <strong>Connect an agent</strong>
        <span style={{ color: muted, fontSize: 13 }}>Run from the Cosmic-Browser folder while the app is open. The token in ~/.cosmic-mcp.token is read automatically; never paste it anywhere.</span>
        {['hermes', 'openclaw', 'claude-code'].map((a) => (
          <code key={a} data-testid={`connect-${a}`} style={{ padding: '8px 10px', borderRadius: 8, background: 'var(--surface-2)', fontSize: 12, overflowWrap: 'anywhere' }}>{connect(a)}</code>
        ))}
      </section>
      {TIERS.map((tier) => {
        const list = tools.filter((t) => tierOf(t) === tier.id)
        return (
          <section key={tier.id} style={card} data-testid={`tier-${tier.id}`}>
            <div><strong>{tier.title} ({list.length})</strong><div style={{ color: muted, fontSize: 12.5 }}>{tier.blurb}</div></div>
            <div style={{ display: 'grid', gap: 6, gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
              {list.map((t) => (
                <div key={t.name} title={t.description} style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 12.5, minWidth: 0 }}>
                  <div style={{ fontWeight: 700 }}>{t.title}</div>
                  <code style={{ color: muted, fontSize: 11.5 }}>{t.name}</code>
                </div>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
