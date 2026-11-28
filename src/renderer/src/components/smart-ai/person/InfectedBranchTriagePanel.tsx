import React, { useEffect, useState } from 'react'
import type { InfectedBranchTriageItem } from '../../../../../shared/laptop'
import { muted } from './ui'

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
    <section data-testid="infected-branch-triage" className="u-card u-bdc-warn" style={{ display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div>
          <strong style={{ fontSize: 13.5 }}>🌿 Historical Infected Branch Triage (Read-Only)</strong>
          <div className="u-muted" style={{ fontSize: 12 }}>Inspects Orbit-Dashboards, functional-spatula, paperclip & B.JobPortalApp without mutating git history.</div>
        </div>
        <button type="button" data-testid="triage-refresh-btn" disabled={busy} onClick={() => void inspect()} className="u-bd-warn-soft u-wash-warn u-warn" style={{ padding: '6px 10px', borderRadius: 6, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
          {busy ? 'Inspecting…' : 'Inspect Branches'}
        </button>
      </div>
      {err ? <div className="u-bad" style={{ fontSize: 12 }}>{err}</div> : null}
      <div style={{ display: 'grid', gap: 6 }}>
        {items.map((item) => (
          <div key={item.repoName} className="u-s2 u-bd" style={{ padding: '8px 10px', borderRadius: 8, fontSize: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <strong>{item.repoName}</strong>
              <span className="u-dyn-fg" style={{ '--dyn-fg': item.status === 'needs-triage' ? 'var(--warning)' : item.status === 'clean' ? 'var(--success)' : muted }}>
                {item.status === 'needs-triage' ? `${item.infectedBranches.length} branch(es) to review` : item.status === 'clean' ? 'Clean' : 'Not on disk'}
              </span>
            </div>
            {item.infectedBranches.length > 0 ? (
              <div className="u-sec" style={{ marginTop: 4 }}>
                Branches: <code>{item.infectedBranches.join(', ')}</code>
                {item.recommendedCommands.length > 0 ? (
                  <pre className="u-s1 u-bd" style={{ margin: '4px 0 0', padding: 6, borderRadius: 6, fontSize: 11, overflow: 'auto' }}>{item.recommendedCommands.join('\n')}</pre>
                ) : null}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  )
}
