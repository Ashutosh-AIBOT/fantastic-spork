import React, { useState } from 'react'

interface Check { name: string; ok: boolean; detail: string }

/** Global Settings → Card Defaults: check that every card holds its profile's Google login and that its open tabs use the card's session. */
export function SessionAuditSection(): React.JSX.Element {
  const [rows, setRows] = useState<Check[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = async (): Promise<void> => {
    setBusy(true); setError(null)
    try { const r = await window.api?.collections?.auditSessions?.(); if (r?.ok) setRows(r.value); else setError(r ? r.error : 'The check is not available.') } finally { setBusy(false) }
  }
  const failed = rows?.filter((r) => !r.ok).length ?? 0
  return (
    <section data-testid="session-audit" style={{ padding: '16px 18px', border: '1px solid var(--border)', borderRadius: 12, background: 'var(--surface-1)', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div><b style={{ color: 'var(--text)', fontSize: 15 }}>🔐 Google sessions of cards</b>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Every card gets its profile's Google login, and every website tab of the card shares it. Open the card's tabs first, then check: it also asks Google whether each card is signed in (counts only, no names).</div></div>
      <button type="button" disabled={busy} onClick={() => void run()} style={{ alignSelf: 'flex-start', padding: '7px 14px', borderRadius: 8, border: '1px solid var(--border-strong)', background: 'var(--surface-2)', color: 'var(--text)', cursor: 'pointer' }}>{busy ? 'Checking…' : 'Check Google sessions'}</button>
      {error ? <p role="alert" style={{ color: 'var(--danger)', margin: 0 }}>{error}</p> : null}
      {rows ? <>
        <p style={{ margin: 0, color: failed ? 'var(--danger)' : 'var(--success)', fontWeight: 600 }}>{failed ? `${failed} of ${rows.length} checks need attention` : `All ${rows.length} checks passed`}</p>
        <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 4 }}>{rows.map((r, i) => <li key={i} style={{ fontSize: 12, color: r.ok ? 'var(--text-secondary)' : 'var(--danger)' }}>{r.ok ? '✅' : '⚠️'} <b>{r.name}</b> — {r.detail}</li>)}</ul>
      </> : null}
    </section>
  )
}
