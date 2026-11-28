import React, { useEffect, useState } from 'react'
import type { WorkshopRepoEntry, WorkshopSyncMode, WorkshopSyncResult } from '../../../../../shared/laptop'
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
      <header className="u-card u-wash-accent u-bd-accent-soft page-header" style={{ flexWrap: 'wrap', gap: 12 }}>
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" /></svg>
        </span>
        <div style={{ flex: '1 1 220px', minWidth: 0 }}>
          <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 28px)', fontWeight: 600 }}>Workshop & GitHub Sync</h1>
          <p className="u-sec" style={{ margin: '2px 0 0', fontSize: 13 }}>yamilogic (yami branch) & upstream sync across Creator-Workshop with pre-pull/push mini scan (gh keyring auth only).</p>
        </div>
        <div className="actions" style={{ display: 'flex', gap: 8 }}>
          <button type="button" data-testid="workshop-discover-btn" disabled={discoverBusy} onClick={() => void discover()} className="u-bd-info-soft u-wash-info u-info" style={{ padding: '8px 12px', borderRadius: 8, fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
            {discoverBusy ? 'Discovering…' : 'Discover Upstreams'}
          </button>
          <button type="button" data-testid="workshop-refresh-btn" onClick={() => void load()} className="u-bd-strong u-hover u-text" style={{ padding: '8px 12px', borderRadius: 8, fontSize: 12.5, cursor: 'pointer' }}>
            Refresh
          </button>
        </div>
      </header>

      <MorningRoutineBanner />

      {error ? <div className="u-card u-bdc-bad u-bad" style={{ fontSize: 13 }}>{error}</div> : null}
      {notice ? <div className="u-card u-bdc-ok u-ok" style={{ fontSize: 13 }}>{notice}</div> : null}
      {lastResult ? (
        <div data-testid="workshop-last-result" className={['u-card', (lastResult.ok ? 'u-bdc-ok' : 'u-bdc-bad')].filter(Boolean).join(' ')} style={{ fontSize: 13 }}>
          <strong>{lastResult.repoName} [{lastResult.status.toUpperCase()}]:</strong> {lastResult.summary}
          {lastResult.conflictReport ? <pre className="u-s2 u-bd" style={{ margin: '8px 0 0', padding: 8, borderRadius: 6, fontSize: 11, overflow: 'auto' }}>{lastResult.conflictReport}</pre> : null}
        </div>
      ) : null}

      <section className="u-card" style={{ display: 'grid', gap: 10 }}>
        <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Creator-Workshop Repositories ({repos.length})</h2>
        {repos.length === 0 ? (
          <p className="u-muted" style={{ margin: 0, fontSize: 13 }}>No git repositories found in ~/Desktop/Creator-Workshop.</p>
        ) : repos.map((repo) => (
          <WorkshopRepoRow key={repo.path} repo={repo} busy={busyRepo === repo.name} onModeChange={(n, m) => void changeMode(n, m)} onSync={(n) => void syncRepo(n)} />
        ))}
      </section>
    </div>
  )
}
