import React, { useEffect, useState } from 'react'
import type { BackupCleanupPlan, BackupCleanupResult } from '../../../../../shared/laptop'
import { BackupCleanupList } from './BackupCleanupList'
import { card, muted } from './ui'

const fmtSize = (b: number): string => (b >= 1e9 ? `${(b / 1e9).toFixed(2)} GB` : `${(b / 1e6).toFixed(1)} MB`)

export function BackupCleanupPage(): React.JSX.Element {
  const [plan, setPlan] = useState<BackupCleanupPlan | null>(null)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [selectedRepos, setSelectedRepos] = useState<Set<string>>(new Set())
  const [selectedTargets, setSelectedTargets] = useState<Set<string>>(new Set())
  const [result, setResult] = useState<BackupCleanupResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = async (force = false): Promise<void> => {
    const fn = window.api?.collections?.laptopBackupCleanupPlan
    if (typeof fn !== 'function') return
    setLoading(true)
    setError(null)
    try {
      const res = await fn(force)
      if (res.ok) setPlan(res.value)
      else setError(res.error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const fn = window.api?.collections?.laptopBackupCleanupPlan
    if (typeof fn !== 'function') return
    void fn(false).then((res) => {
      if (res.ok) setPlan(res.value)
      else setError(res.error)
    })
  }, [])

  const toggle = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, key: string): void => {
    setter((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const execute = async (): Promise<void> => {
    if (selectedRepos.size === 0 && selectedTargets.size === 0) return
    setBusy(true)
    setError(null)
    try {
      const res = await window.api.collections.laptopBackupCleanupExecute({
        approvedRepoPaths: [...selectedRepos],
        approvedTargetIds: [...selectedTargets]
      })
      if (res.ok) {
        setResult(res.value)
        setSelectedRepos(new Set())
        setSelectedTargets(new Set())
        await load(true)
      } else setError(res.error)
    } finally {
      setBusy(false)
    }
  }

  const totalSelected = selectedRepos.size + selectedTargets.size

  return (
    <div data-testid="backup-cleanup-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 16 }}>
      <header style={{ ...card, background: 'color-mix(in srgb, var(--success) 10%, var(--surface-1))', border: '1px solid color-mix(in srgb, var(--success) 32%, transparent)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 30px)', fontWeight: 800 }}>🧹 Backup-Aware Cleanup</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 13 }}>Unlimited repo discovery + Docker/pacman cache reclamation. Zero auto-delete: only checked items are removed.</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" data-testid="cleanup-rescan-btn" disabled={loading} onClick={() => void load(true)} style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border-strong)', background: 'var(--hover)', color: 'var(--text)', fontSize: 12.5, cursor: 'pointer' }}>
            {loading ? 'Scanning…' : 'Rescan All Repos'}
          </button>
          <button type="button" data-testid="cleanup-execute-btn" disabled={busy || totalSelected === 0} onClick={() => void execute()} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid color-mix(in srgb, var(--success) 45%, transparent)', background: 'color-mix(in srgb, var(--success) 14%, transparent)', color: 'var(--success)', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
            {busy ? 'Cleaning…' : `Clean Approved (${totalSelected})`}
          </button>
        </div>
      </header>

      {error ? <div style={{ ...card, borderColor: 'color-mix(in srgb, var(--danger) 45%, transparent)', color: 'var(--danger)', fontSize: 13 }}>{error}</div> : null}
      {result ? (
        <div data-testid="cleanup-result" style={{ ...card, borderColor: 'color-mix(in srgb, var(--success) 45%, transparent)', fontSize: 13 }}>
          Freed {fmtSize(result.totalFreedBytes)} ({result.deletedRepos.length} repo(s), {result.cleanedTargets.length} cache target(s)).
          {result.deletedRepos.length > 0 ? <span style={{ color: muted }}> Repos went to the Cosmic trash — restore them for 7 days in 🔒 Protected Items.</span> : null}
          {result.rejected.length > 0 ? <span style={{ color: 'var(--warning)' }}> Rejected: {result.rejected.join(', ')}</span> : null}
        </div>
      ) : null}

      {plan ? (
        <>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', color: muted, fontSize: 12.5 }}>
            <span>Repos discovered: <strong style={{ color: 'var(--text)' }}>{plan.repos.length}</strong></span>
            <span>Safe to delete: <strong style={{ color: 'var(--success)' }}>{plan.safeReposCount}</strong> ({fmtSize(plan.totalSafeReposBytes)})</span>
            <span>Reclaimable caches: <strong style={{ color: 'var(--success)' }}>{fmtSize(plan.totalReclaimableBytes)}</strong></span>
          </div>
          <BackupCleanupList repos={plan.repos} reclaimable={plan.reclaimable} selectedRepos={selectedRepos} selectedTargets={selectedTargets} onToggleRepo={(p) => toggle(setSelectedRepos, p)} onToggleTarget={(id) => toggle(setSelectedTargets, id)} />
        </>
      ) : <section style={card}><p style={{ margin: 0, color: muted, fontSize: 13 }}>{loading ? 'Scanning all laptop git repos and caches…' : 'Ready to scan.'}</p></section>}
    </div>
  )
}
