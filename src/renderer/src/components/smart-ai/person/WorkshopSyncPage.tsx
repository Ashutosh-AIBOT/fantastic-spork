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
    <div data-testid="workshop-sync-page" className="s-38adf837">
      <header className="u-card u-wash-accent u-bd-accent-soft page-header s-a902976e">
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" /></svg>
        </span>
        <div className="s-76cb05bf">
          <h1 data-testid="page-title" className="s-febf4dca">Workshop & GitHub Sync</h1>
          <p className="u-sec s-dbbc2377">yamilogic (yami branch) & upstream sync across Creator-Workshop with pre-pull/push mini scan (gh keyring auth only).</p>
        </div>
        <div className="actions s-b9b7b537">
          <button type="button" data-testid="workshop-discover-btn" disabled={discoverBusy} onClick={() => void discover()} className="u-bd-info-soft u-wash-info u-info s-31539770">
            {discoverBusy ? 'Discovering…' : 'Discover Upstreams'}
          </button>
          <button type="button" data-testid="workshop-refresh-btn" onClick={() => void load()} className="u-bd-strong u-hover u-text s-3e6dbb8f">
            Refresh
          </button>
        </div>
      </header>

      <MorningRoutineBanner />

      {error ? <div className="u-card u-bdc-bad u-bad s-a5418807">{error}</div> : null}
      {notice ? <div className="u-card u-bdc-ok u-ok s-a5418807">{notice}</div> : null}
      {lastResult ? (
        <div data-testid="workshop-last-result" className={['u-card', (lastResult.ok ? 'u-bdc-ok' : 'u-bdc-bad')].filter(Boolean).join(' ')} style={{ fontSize: 13 }}>
          <strong>{lastResult.repoName} [{lastResult.status.toUpperCase()}]:</strong> {lastResult.summary}
          {lastResult.conflictReport ? <pre className="u-s2 u-bd s-4b0f26f5">{lastResult.conflictReport}</pre> : null}
        </div>
      ) : null}

      <section className="u-card s-5f73fd35">
        <h2 className="s-20578ec9">Creator-Workshop Repositories ({repos.length})</h2>
        {repos.length === 0 ? (
          <p className="u-muted s-9b0c8c0a">No git repositories found in ~/Desktop/Creator-Workshop.</p>
        ) : repos.map((repo) => (
          <WorkshopRepoRow key={repo.path} repo={repo} busy={busyRepo === repo.name} onModeChange={(n, m) => void changeMode(n, m)} onSync={(n) => void syncRepo(n)} />
        ))}
      </section>
    </div>
  )
}
