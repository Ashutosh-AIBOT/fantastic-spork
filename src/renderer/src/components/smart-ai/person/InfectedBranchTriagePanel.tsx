import React, { useEffect, useState } from 'react'
import type { InfectedBranchTriageItem } from '../../../../../shared/laptop'
import { card, muted } from './ui'

export function InfectedBranchTriagePanel(): React.JSX.Element {
  const [items, setItems] = useState<InfectedBranchTriageItem[]>([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const inspect = async (): Promise<void> => {
    const fn = window.api?.collections?.laptopInfectedBranches
    if (typeof fn !== 'function') return
    setBusy(true)
    setErr(null)
    try {
      const res = await fn()
      if (res.ok) setItems(res.value)
      else setErr(res.error)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    const fn = window.api?.collections?.laptopInfectedBranches
    if (typeof fn !== 'function') return
    void fn().then((res) => {
      if (res.ok) setItems(res.value)
      else setErr(res.error)
    })
  }, [])

  return (
    <section data-testid="infected-branch-triage" style={{ ...card, display: 'grid', gap: 8, borderColor: 'rgba(245,158,11,0.35)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div>
          <strong style={{ fontSize: 13.5 }}>🌿 Historical Infected Branch Triage (Read-Only)</strong>
          <div style={{ color: muted, fontSize: 12 }}>Inspects Orbit-Dashboards, functional-spatula, paperclip & B.JobPortalApp without mutating git history.</div>
        </div>
        <button type="button" data-testid="triage-refresh-btn" disabled={busy} onClick={() => void inspect()} style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid rgba(245,158,11,0.5)', background: 'rgba(245,158,11,0.12)', color: '#fef3c7', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
          {busy ? 'Inspecting…' : 'Inspect Branches'}
        </button>
      </div>
      {err ? <div style={{ color: '#fca5a5', fontSize: 12 }}>{err}</div> : null}
      <div style={{ display: 'grid', gap: 6 }}>
        {items.map((item) => (
          <div key={item.repoName} style={{ padding: '8px 10px', borderRadius: 8, background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.06)', fontSize: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <strong>{item.repoName}</strong>
              <span style={{ color: item.status === 'needs-triage' ? '#fde68a' : item.status === 'clean' ? '#86efac' : muted }}>
                {item.status === 'needs-triage' ? `${item.infectedBranches.length} branch(es) to review` : item.status === 'clean' ? 'Clean' : 'Not on disk'}
              </span>
            </div>
            {item.infectedBranches.length > 0 ? (
              <div style={{ marginTop: 4, color: '#cbd5e1' }}>
                Branches: <code>{item.infectedBranches.join(', ')}</code>
                {item.recommendedCommands.length > 0 ? (
                  <pre style={{ margin: '4px 0 0', padding: 6, borderRadius: 6, background: 'rgba(2,6,23,0.75)', fontSize: 11, overflow: 'auto' }}>{item.recommendedCommands.join('\n')}</pre>
                ) : null}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  )
}
