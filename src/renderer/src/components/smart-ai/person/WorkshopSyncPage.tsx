import React, { useEffect, useState } from 'react'
import type { WorkshopRepoEntry, WorkshopSyncMode, WorkshopSyncResult } from '../../../../../shared/laptop'
import { card, muted } from './ui'
import { MorningRoutineBanner } from './MorningRoutineBanner'
import { WorkshopRepoRow } from './WorkshopRepoRow'

export function WorkshopSyncPage(): React.JSX.Element {
  const [repos, setRepos] = useState<WorkshopRepoEntry[]>([])
  const [busyRepo, setBusyRepo] = useState<string | null>(null)
  const [discoverBusy, setDiscoverBusy] = useState(false)
  const [lastResult, setLastResult] = useState<WorkshopSyncResult | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = async (): Promise<void> => {
    const fn = window.api?.collections?.laptopWorkshopList
    if (typeof fn !== 'function') return
    const res = await fn()
    if (res.ok) setRepos(res.value)
    else setError(res.error)
  }

  useEffect(() => {
    const fn = window.api?.collections?.laptopWorkshopList
    if (typeof fn !== 'function') return
    void fn().then((res) => {
      if (res.ok) setRepos(res.value)
      else setError(res.error)
    })
  }, [])

  const discover = async (): Promise<void> => {
    setDiscoverBusy(true)
    setError(null)
    setNotice(null)
    try {
      const res = await window.api.collections.laptopWorkshopDiscover()
      if (res.ok) {
        setRepos(res.value.repos)
        setNotice(`Discovered ${res.value.updated} missing upstream remote(s).`)
      } else setError(res.error)
    } finally {
      setDiscoverBusy(false)
    }
  }

  const changeMode = async (repoName: string, mode: WorkshopSyncMode): Promise<void> => {
    setError(null)
    const res = await window.api.collections.laptopWorkshopSetMode({ repoName, mode })
    if (res.ok) setRepos(res.value)
    else setError(res.error)
  }

  const syncRepo = async (repoName: string): Promise<void> => {
    setBusyRepo(repoName)
    setError(null)
    setNotice(null)
    try {
      const res = await window.api.collections.laptopWorkshopSync({ repoName })
      if (res.ok) {
        setLastResult(res.value)
        await load()
      } else setError(res.error)
    } finally {
      setBusyRepo(null)
    }
  }

  return (
    <div data-testid="workshop-sync-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 16 }}>
      <header style={{ ...card, background: 'color-mix(in srgb, var(--accent) 10%, var(--surface-1))', border: '1px solid color-mix(in srgb, var(--accent) 32%, transparent)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 30px)', fontWeight: 800 }}>🔄 Workshop & GitHub Sync</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 13 }}>yamilogic (yami branch) & upstream sync across Creator-Workshop with pre-pull/push mini scan (gh keyring auth only).</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" data-testid="workshop-discover-btn" disabled={discoverBusy} onClick={() => void discover()} style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid color-mix(in srgb, var(--info) 45%, transparent)', background: 'color-mix(in srgb, var(--info) 14%, transparent)', color: 'var(--info)', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
            {discoverBusy ? 'Discovering…' : 'Discover Upstreams'}
          </button>
          <button type="button" data-testid="workshop-refresh-btn" onClick={() => void load()} style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border-strong)', background: 'var(--hover)', color: 'var(--text)', fontSize: 12.5, cursor: 'pointer' }}>
            Refresh
          </button>
        </div>
      </header>

      <MorningRoutineBanner />

      {error ? <div style={{ ...card, borderColor: 'color-mix(in srgb, var(--danger) 45%, transparent)', color: 'var(--danger)', fontSize: 13 }}>{error}</div> : null}
      {notice ? <div style={{ ...card, borderColor: 'color-mix(in srgb, var(--success) 45%, transparent)', color: 'var(--success)', fontSize: 13 }}>{notice}</div> : null}
      {lastResult ? (
        <div data-testid="workshop-last-result" style={{ ...card, borderColor: lastResult.ok ? 'color-mix(in srgb, var(--success) 40%, transparent)' : 'color-mix(in srgb, var(--danger) 45%, transparent)', fontSize: 13 }}>
          <strong>{lastResult.repoName} [{lastResult.status.toUpperCase()}]:</strong> {lastResult.summary}
          {lastResult.conflictReport ? <pre style={{ margin: '8px 0 0', padding: 8, borderRadius: 6, background: 'var(--surface-2)', border: '1px solid var(--border)', fontSize: 11, overflow: 'auto' }}>{lastResult.conflictReport}</pre> : null}
        </div>
      ) : null}

      <section style={{ ...card, display: 'grid', gap: 10 }}>
        <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Creator-Workshop Repositories ({repos.length})</h2>
        {repos.length === 0 ? (
          <p style={{ margin: 0, color: muted, fontSize: 13 }}>No git repositories found in ~/Desktop/Creator-Workshop.</p>
        ) : repos.map((repo) => (
          <WorkshopRepoRow key={repo.path} repo={repo} busy={busyRepo === repo.name} onModeChange={(n, m) => void changeMode(n, m)} onSync={(n) => void syncRepo(n)} />
        ))}
      </section>
    </div>
  )
}
