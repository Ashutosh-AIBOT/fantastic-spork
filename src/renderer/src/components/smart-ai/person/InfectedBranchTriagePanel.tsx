import React, { useEffect, useState } from 'react'
import type { InfectedBranchTriageItem } from '../../../../../shared/laptop'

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
    <section data-testid="infected-branch-triage" className="u-card u-bdc-warn s-d7263132">
      <div className="s-10724976">
        <div>
          <strong className="s-e41405c9">🌿 Historical Infected Branch Triage (Read-Only)</strong>
          <div className="u-muted s-11fcdc57">Inspects Orbit-Dashboards, functional-spatula, paperclip & B.JobPortalApp without mutating git history.</div>
        </div>
        <button type="button" data-testid="triage-refresh-btn" disabled={busy} onClick={() => void inspect()} className="u-bd-warn-soft u-wash-warn u-warn s-c0924ff2">
          {busy ? 'Inspecting…' : 'Inspect Branches'}
        </button>
      </div>
      {err ? <div className="u-bad s-11fcdc57">{err}</div> : null}
      <div className="s-9dde1686">
        {items.map((item) => (
          <div key={item.repoName} className="u-s2 u-bd s-c85fbc2a">
            <div className="s-d466b1a0">
              <strong>{item.repoName}</strong>
              <span className="u-dyn-fg" style={{ '--dyn-fg': item.status === 'needs-triage' ? 'var(--warning)' : item.status === 'clean' ? 'var(--success)' : 'var(--text-muted)' }}>
                {item.status === 'needs-triage' ? `${item.infectedBranches.length} branch(es) to review` : item.status === 'clean' ? 'Clean' : 'Not on disk'}
              </span>
            </div>
            {item.infectedBranches.length > 0 ? (
              <div className="u-sec s-6b1f0d97">
                Branches: <code>{item.infectedBranches.join(', ')}</code>
                {item.recommendedCommands.length > 0 ? (
                  <pre className="u-s1 u-bd s-4d5930bd">{item.recommendedCommands.join('\n')}</pre>
                ) : null}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  )
}
