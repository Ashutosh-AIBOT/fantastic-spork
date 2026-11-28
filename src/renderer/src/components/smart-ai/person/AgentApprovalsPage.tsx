import React, { useCallback, useEffect, useState } from 'react'
import type { ApprovalsState, PendingApproval } from '../../../../../shared/card-control'
import { card, ghost, muted, primary } from './ui'

const EMPTY: ApprovalsState = { pending: [], history: [] }
const when = (iso: string): string => new Date(iso).toLocaleString()
const agentOf = (caller: string): string => caller.replace(/^mcp:/, '')

function PendingRow({ item, busy, onDecide }: { item: PendingApproval; busy: boolean; onDecide: (id: string, approved: boolean) => void }): React.JSX.Element {
  return (
    <div data-testid={`approval-${item.id}`} style={{ padding: '12px 14px', borderRadius: 10, border: '1px solid color-mix(in srgb, var(--warning) 35%, transparent)', background: 'color-mix(in srgb, var(--warning) 6%, transparent)', display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
        <strong>{item.title}</strong>
        <span style={{ color: muted, fontSize: 12 }}>asked by {agentOf(item.caller)} · {when(item.requestedAt)} · expires {when(item.expiresAt)}</span>
      </div>
      <pre style={{ margin: 0, padding: 10, borderRadius: 8, background: 'var(--surface-2)', fontSize: 12, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{item.tool} {JSON.stringify(item.args, null, 2)}</pre>
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" data-testid={`approve-${item.id}`} disabled={busy} style={primary} onClick={() => onDecide(item.id, true)}>Approve &amp; run</button>
        <button type="button" data-testid={`reject-${item.id}`} disabled={busy} style={ghost} onClick={() => onDecide(item.id, false)}>Reject</button>
      </div>
    </div>
  )
}

/** Agent actions that can delete or promote something wait here until the person approves or rejects them. */
export function AgentApprovalsPage({ belongs, title = '✅ Approvals', intro }: {
  /** Shows only the requests of one card's scope (P13 Permissions); all requests when left out. */
  belongs?: (a: PendingApproval) => boolean
  title?: string
  intro?: string
} = {}): React.JSX.Element {
  const [raw, setState] = useState<ApprovalsState>(EMPTY)
  const state: ApprovalsState = belongs ? { pending: raw.pending.filter(belongs), history: raw.history.filter(belongs) } : raw
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const load = useCallback(async (): Promise<void> => {
    const fn = window.api?.collections?.cardControlApprovals
    if (typeof fn !== 'function') return
    const res = await fn()
    if (res.ok) setState(res.value)
    else setErr(res.error)
  }, [])

  useEffect(() => {
    void load()
    const t = setInterval(() => { void load() }, 5000)
    return () => clearInterval(t)
  }, [load])

  const decide = async (approvalId: string, approved: boolean): Promise<void> => {
    const fn = window.api?.collections?.cardControlDecide
    if (typeof fn !== 'function') return
    setBusy(true); setErr(null)
    try {
      const res = await fn({ approvalId, approved })
      if (!res.ok) setErr(res.error)
      else if (res.value.outcome && !res.value.outcome.ok) setErr(res.value.outcome.error ?? 'The action failed.')
      await load()
    } finally { setBusy(false) }
  }

  return (
    <div data-testid="agent-approvals-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 16 }}>
      <header>
        <h1 style={{ margin: 0, fontSize: 'clamp(24px, 3vw, 34px)', fontWeight: 800 }}>{title}</h1>
        <p style={{ margin: '4px 0 0', color: muted }}>{intro ?? 'Agents (Hermes, OpenClaw, Claude Code…) can read and change this card at once. Anything that deletes or promotes something waits here for you.'}</p>
      </header>
      {err ? <div role="alert" style={{ color: 'var(--danger)' }}>{err}</div> : null}
      <section style={card}>
        <strong>Waiting ({state.pending.length})</strong>
        {state.pending.length === 0 ? <span style={{ color: muted }}>Nothing is waiting for you.</span> : null}
        {state.pending.map((p) => <PendingRow key={p.id} item={p} busy={busy} onDecide={(id, ok) => void decide(id, ok)} />)}
      </section>
      <section style={card}>
        <strong>Recent decisions</strong>
        {state.history.length === 0 ? <span style={{ color: muted }}>None yet.</span> : null}
        {state.history.slice(0, 30).map((h) => (
          <div key={`${h.id}-${h.decidedAt}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13, flexWrap: 'wrap' }}>
            <span>{h.title} <span style={{ color: muted }}>· {agentOf(h.caller)}</span></span>
            <span style={{ color: h.decision === 'approved' ? (h.outcome?.ok === false ? 'var(--danger)' : 'var(--success)') : muted }}>
              {h.decision}{h.outcome?.ok === false ? ` — failed: ${h.outcome.error ?? ''}` : ''} · {when(h.decidedAt)}
            </span>
          </div>
        ))}
      </section>
    </div>
  )
}
