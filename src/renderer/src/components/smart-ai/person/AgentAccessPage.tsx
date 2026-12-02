import React, { useEffect, useState } from 'react'
import type { CardToolInfo } from '../../../../../shared/card-control'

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

  const cardId = `vp-${personId.replace(/^vp-person-/, '')}-card-profilehome`
  const connect = (agent: string): string => `node ${SCRIPT} --card ${cardId} --agent ${agent}`

  return (
    <div data-testid="agent-access-page" className="s-38adf837">
      <header className="page-header">
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 3v5M15 3v5M6 8h12v4a6 6 0 0 1-12 0zM12 18v3" /></svg>
        </span>
        <div className="s-6c9f0cb1">
          <h1 className="s-febf4dca">Agent Access</h1>
          <p className="u-muted s-dbbc2377">{tools.length} tools agents can use on this card over MCP. Every call is written to this card’s log.</p>
        </div>
      </header>
      {err ? <div role="alert" className="u-bad">{err}</div> : null}
      <section className="u-card">
        <strong>Connect an agent</strong>
        <span className="u-muted s-a5418807">Run from the Cosmic-Browser folder while the app is open. The token in ~/.cosmic-mcp.token is read automatically; never paste it anywhere.</span>
        {['hermes', 'openclaw', 'claude-code', 'agy'].map((a) => (
          <code key={a} data-testid={`connect-${a}`} className="u-s2 s-4161418f">{connect(a)}</code>
        ))}
      </section>
      {TIERS.map((tier) => {
        const list = tools.filter((t) => tierOf(t) === tier.id)
        return (
          <section key={tier.id} className="u-card" data-testid={`tier-${tier.id}`}>
            <div><strong>{tier.title} ({list.length})</strong><div className="u-muted s-9a27cea0">{tier.blurb}</div></div>
            <div className="s-876fed98">
              {list.map((t) => (
                <div key={t.name} title={t.description} className="u-bd s-43a1b4d2">
                  <div className="s-5db75d4d">{t.title}</div>
                  <code className="u-muted s-957b2af2">{t.name}</code>
                </div>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
