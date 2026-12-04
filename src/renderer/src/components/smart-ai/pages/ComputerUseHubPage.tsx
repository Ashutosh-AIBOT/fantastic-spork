import React, { useCallback, useEffect, useState } from 'react'
import type { CardContext } from '../../../lib/activity/capture'

interface CuaSession {
  sessionId: string
  cardId: string
  cardName: string
  level: string
  agent: string
  source: 'sidebar' | 'mcp'
  status: 'active' | 'queued'
  task: string
  resource?: string
  urgency: string
  estimatedTimeSec: number
  ramMb: number
  startedAt: number
}

interface CuaA2aMessage {
  id: string
  at: number
  fromLabel: string
  toLabel: string
  resource?: string
  urgency: string
  estimatedTimeSec: number
  message: string
  outcome: string
}

interface CuaHubState {
  ram: { totalGb: number; usedGb: number; freeGb: number; usedPercent: number }
  settings: { ramLimitPercent: number; autoKillEnabled: boolean }
  sessions: CuaSession[]
  a2aFeed: CuaA2aMessage[]
}

/** Shared Computer Use Hub page across every card (L1-L12): RAM Guard, active/queued agents, and A2A negotiation feed. */
export function ComputerUseHubPage({ ctx }: { ctx: CardContext }): React.JSX.Element {
  const [state, setState] = useState<CuaHubState | null>(null)
  const [limitDraft, setLimitDraft] = useState<number>(80)
  const api = window.api?.collections

  const load = useCallback(async () => {
    const r = await api?.cuaHubState?.()
    if (r?.ok && r.value && typeof r.value === 'object') {
      const s = r.value as CuaHubState
      setState(s)
      setLimitDraft(s.settings.ramLimitPercent)
    }
  }, [api])

  useEffect(() => {
    void load()
    const t = setInterval(() => void load(), 3000)
    const onSync = (): void => { void load() }
    window.addEventListener('cosmic:freelancer-controller-sync', onSync)
    return () => { clearInterval(t); window.removeEventListener('cosmic:freelancer-controller-sync', onSync) }
  }, [load])

  const saveSettings = async (patch: { ramLimitPercent?: number; autoKillEnabled?: boolean }): Promise<void> => {
    await api?.cuaHubUpdateSettings?.(patch)
    await load()
  }

  const toggleThisCard = async (enabled: boolean): Promise<void> => {
    await api?.cuaHubToggle?.({ cardId: ctx.cardId, cardName: ctx.label, level: ctx.level === 'app' ? 'L11' : ctx.level, ...(ctx.cardType ? { cardType: ctx.cardType } : {}), agent: 'Xomni', enabled, task: enabled ? 'Active in Computer Use Hub' : undefined })
    await load()
    window.dispatchEvent(new CustomEvent('cosmic:freelancer-controller-sync', { detail: { cardId: ctx.cardId } }))
  }

  const ram = state?.ram ?? { totalGb: 0, usedGb: 0, freeGb: 0, usedPercent: 0 }
  const settings = state?.settings ?? { ramLimitPercent: 80, autoKillEnabled: true }
  const sessions = state?.sessions ?? []
  const feed = state?.a2aFeed ?? []
  const mySession = sessions.find((s) => s.cardId === ctx.cardId)
  const overLimit = ram.usedPercent >= settings.ramLimitPercent

  return (
    <div data-testid="card-cua-hub-page" className="s-9d12884b" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <header className="page-header">
        <span className="icon-tile" aria-hidden="true">🖥️</span>
        <div className="s-6c9f0cb1">
          <h1 className="s-febf4dca">Computer Use Hub · {ctx.label}</h1>
          <p className="u-muted s-dbbc2377">All active Xomni, Hermes &amp; OpenClaw Computer Use agents across cards, live RAM Guard, and A2A resource negotiation. Tasks auto-turn OFF on finish.</p>
        </div>
        <button type="button" onClick={() => void toggleThisCard(!mySession)} style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid var(--border-strong)', background: mySession ? 'rgba(239,68,68,0.18)' : 'rgba(34,197,94,0.18)', color: 'var(--text)', cursor: 'pointer', fontWeight: 600, fontSize: 12 }}>
          {mySession ? 'Turn OFF This Card' : 'Turn ON This Card'}
        </button>
      </header>

      <section style={{ padding: 12, borderRadius: 12, border: '1px solid var(--border-subtle)', background: 'rgba(255,255,255,0.02)', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <strong>System RAM: {ram.usedGb} GB / {ram.totalGb} GB ({ram.usedPercent}%)</strong>
            {overLimit ? <span style={{ marginLeft: 8, color: '#f87171', fontSize: 12 }}>⚠ Above {settings.ramLimitPercent}% limit</span> : null}
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
            <input type="checkbox" checked={settings.autoKillEnabled} onChange={(e) => void saveSettings({ autoKillEnabled: e.target.checked })} />
            <span>Auto-kill lowest priority task when over limit</span>
          </label>
        </div>
        <div style={{ height: 8, borderRadius: 999, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
          <div style={{ width: `${Math.min(100, ram.usedPercent)}%`, height: '100%', background: overLimit ? '#ef4444' : '#38bdf8' }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12 }}>
          <span className="u-muted">RAM Limit:</span>
          <input type="range" min={40} max={95} value={limitDraft} onChange={(e) => setLimitDraft(Number(e.target.value))} onMouseUp={() => void saveSettings({ ramLimitPercent: limitDraft })} onTouchEnd={() => void saveSettings({ ramLimitPercent: limitDraft })} />
          <span>{limitDraft}%</span>
          <button type="button" onClick={() => void saveSettings({ ramLimitPercent: limitDraft })} style={{ fontSize: 11, padding: '2px 8px', borderRadius: 6, border: '1px solid var(--border-subtle)', background: 'transparent', color: 'var(--text)', cursor: 'pointer' }}>Apply</button>
          <span className="u-muted" style={{ marginLeft: 'auto' }}>{settings.autoKillEnabled ? 'Guard Active' : 'OS Default (No Auto-Kill)'}</span>
        </div>
      </section>

      <section style={{ padding: 12, borderRadius: 12, border: '1px solid var(--border-subtle)', background: 'rgba(255,255,255,0.02)' }}>
        <h2 style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Active &amp; Queued Card Agents ({sessions.length})</h2>
        {sessions.length === 0 ? (
          <p className="u-muted" style={{ fontSize: 12 }}>No cards are currently using Computer Use. Turn ON a card from the Right Sidebar or via MCP.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {sessions.map((s) => (
              <div key={s.sessionId} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-subtle)', background: 'rgba(0,0,0,0.2)' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                    {s.cardName} <span className="u-muted">({s.level})</span> · <span style={{ padding: '1px 6px', borderRadius: 6, background: 'rgba(56,189,248,0.18)', color: '#7dd3fc', fontSize: 11 }}>{s.agent}</span> <span className="u-muted">[{s.source.toUpperCase()}]</span>
                  </div>
                  <div className="u-muted" style={{ fontSize: 11.5 }}>
                    Task: {s.task} {s.resource ? `· Lock: ${s.resource}` : ''} · Urgency: {s.urgency} · Est: {s.estimatedTimeSec}s · ~{s.ramMb} MB
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 10.5, padding: '2px 7px', borderRadius: 999, background: s.status === 'queued' ? 'rgba(245,158,11,0.2)' : 'rgba(34,197,94,0.2)', color: s.status === 'queued' ? '#fbbf24' : '#4ade80' }}>{s.status.toUpperCase()}</span>
                  {s.status === 'queued' ? (
                    <button type="button" onClick={() => void api?.cuaHubForceStart?.({ cardId: s.cardId }).then(load)} style={{ fontSize: 11, padding: '3px 8px', borderRadius: 6, border: '1px solid var(--border-strong)', background: 'rgba(56,189,248,0.18)', color: 'var(--text)', cursor: 'pointer' }}>Force Start</button>
                  ) : null}
                  <button type="button" onClick={() => void api?.cuaHubKillSession?.({ cardId: s.cardId }).then(load)} style={{ fontSize: 11, padding: '3px 8px', borderRadius: 6, border: '1px solid rgba(239,68,68,0.4)', background: 'rgba(239,68,68,0.15)', color: '#fca5a5', cursor: 'pointer' }}>Stop</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section style={{ padding: 12, borderRadius: 12, border: '1px solid var(--border-subtle)', background: 'rgba(255,255,255,0.02)' }}>
        <h2 style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>A2A Resource Negotiation &amp; Guard Log ({feed.length})</h2>
        {feed.length === 0 ? (
          <p className="u-muted" style={{ fontSize: 12 }}>No A2A handoffs or RAM guard events yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 220, overflowY: 'auto' }}>
            {feed.map((m) => (
              <div key={m.id} style={{ fontSize: 11.5, padding: '6px 8px', borderRadius: 6, background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-subtle)' }}>
                <strong>{m.fromLabel} → {m.toLabel}</strong> <span className="u-muted">[{m.outcome}]</span>: {m.message}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
