import React, { useEffect, useState } from 'react'
import type { LaptopStorageReport } from '../../../../../shared/laptop'

const fmtSize = (b: number): string => {
  if (b >= 1e9) return `${(b / 1e9).toFixed(2)} GB`
  if (b >= 1e6) return `${(b / 1e6).toFixed(1)} MB`
  if (b >= 1e3) return `${(b / 1e3).toFixed(0)} KB`
  return `${b} B`
}

const barTone = (pct: number): string => (pct >= 90 ? 'var(--danger)' : pct >= 75 ? 'var(--warning)' : 'var(--success)')

/** Full-laptop Space & Disk Analysis page: partitions, agent/system space hogs, Downloads, Git repos, safe cache cleanup & NVIDIA NIM analysis. */
export function ComputerStoragePage(): React.JSX.Element {
  const [report, setReport] = useState<LaptopStorageReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [aiText, setAiText] = useState<string | null>(null)
  const [aiBusy, setAiBusy] = useState(false)
  const [cleanMsg, setCleanMsg] = useState<string | null>(null)

  const load = async (force = false): Promise<void> => {
    setLoading(true)
    try {
      const r = await window.api.collections.laptopStorage(force)
      if (r.ok) setReport(r.value)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load(false) }, [])

  const runAi = async (): Promise<void> => {
    setAiBusy(true)
    try {
      const r = await window.api.collections.laptopAnalyze('storage')
      if (r.ok) setAiText(r.value)
    } finally {
      setAiBusy(false)
    }
  }

  const cleanCaches = async (ids?: string[]): Promise<void> => {
    const r = await window.api.collections.laptopCleanCache(ids)
    if (r.ok) {
      setCleanMsg(`Reclaimed ${fmtSize(r.value.totalFreedBytes)} from safe caches.`)
      await load(true)
    }
  }

  const maxConsumer = report?.consumers[0]?.bytes || 1

  return (
    <div data-testid="computer-storage-page" className="s-549cf686">
      <header className="u-card u-wash-ok u-bd-ok-soft page-header s-8d25effd">
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5" /></svg>
        </span>
        <div className="s-76cb05bf">
          <h1 data-testid="page-title" className="s-febf4dca">Space & Disk Analysis</h1>
          <p className="u-sec s-dbbc2377">System disks, Hermes/OpenClaw/agent folders, Downloads, Git repos, caches & NVIDIA NIM insights.</p>
        </div>
        <div className="actions s-aea80b72">
          <button type="button" onClick={() => void load(true)} disabled={loading} className="u-bd-strong u-hover u-text s-3258c99d">
            {loading ? 'Scanning…' : '🔄 Rescan'}
          </button>
          <button type="button" onClick={() => void runAi()} disabled={aiBusy || !report} className="u-bd-accent-soft u-accent-soft u-text s-65eba277">
            {aiBusy ? 'Analyzing…' : '🤖 Analyze with NVIDIA NIM'}
          </button>
          <button type="button" onClick={() => void cleanCaches()} disabled={!report || report.totalCleanableBytes === 0} className="u-bd-ok-soft u-wash-ok u-ok s-65eba277">
            🧹 Clean Safe Caches ({report ? fmtSize(report.totalCleanableBytes) : '—'})
          </button>
        </div>
      </header>

      {cleanMsg ? <div className="u-card u-bdc-ok u-ok s-a5418807">{cleanMsg}</div> : null}
      {aiText ? (
        <section className="u-card u-bdc-accent u-wash-accent">
          <h3 className="u-accent s-52448751">🤖 NVIDIA NIM Storage Analysis</h3>
          <pre className="u-sec s-4a7a7f90">{aiText}</pre>
        </section>
      ) : null}

      {report ? (
        <>
          <section className="u-card">
            <h3 className="s-a270944d">System Disks & Partitions</h3>
            <div className="s-cd6e688d">
              {report.disks.map((d) => (
                <div key={d.mount} className="u-s2 u-bd s-fb08afd1">
                  <div className="s-1461bd04">
                    <strong>{d.mount}</strong>
                    <span className="u-dyn-fg" style={{ '--dyn-fg': barTone(d.pct), fontWeight: 700 }}>{d.pct}% used</span>
                  </div>
                  <div className="u-hover s-22eb944c">
                    <div className="u-dyn-bg" style={{ width: `${Math.min(100, d.pct)}%`, height: '100%', borderRadius: 99, '--dyn-bg': barTone(d.pct) }} />
                  </div>
                  <div className="u-muted s-11fcdc57">{fmtSize(d.used)} used of {fmtSize(d.size)} · {fmtSize(d.avail)} free</div>
                </div>
              ))}
            </div>
          </section>

          <section className="u-card">
            <h3 className="s-a270944d">Top Space Consumers (Agents, Downloads, Caches & Folders)</h3>
            <div className="s-5f73fd35">
              {report.consumers.map((c) => (
                <div key={c.path} className="s-5095f43b">
                  <div className="s-1461bd04">
                    <span>{c.label} <small className="u-muted">({c.path})</small></span>
                    <strong>{fmtSize(c.bytes)}</strong>
                  </div>
                  <div className="u-hover s-65665957">
                    <div className="u-dyn-bg" style={{ width: `${Math.max(2, Math.round((c.bytes / maxConsumer) * 100))}%`, height: '100%', borderRadius: 99, '--dyn-bg': c.category === 'agent' ? 'var(--info)' : c.category === 'cache' ? 'var(--warning)' : 'var(--accent)' }} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="s-ac6ba3e0">
            <section className="u-card">
              <h3 className="s-a270944d">Downloads ({fmtSize(report.totalDownloadsBytes)})</h3>
              {report.downloads.length === 0 ? <p className="u-muted s-2a0ca835">Downloads folder is empty.</p> : (
                <div className="s-1486d0d8">
                  {report.downloads.slice(0, 15).map((d) => (
                    <div key={d.path} className="u-bb s-d9a95257">
                      <span className="s-1f48e7a1">{d.name}</span>
                      <strong className="s-b62856e7">{fmtSize(d.bytes)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="u-card">
              <h3 className="s-a270944d">Downloaded Git Repos ({report.repos.length} · {fmtSize(report.totalReposBytes)})</h3>
              {report.repos.length === 0 ? <p className="u-muted s-2a0ca835">No Git repositories found.</p> : (
                <div className="s-1486d0d8">
                  {report.repos.map((r) => (
                    <div key={r.path} className="u-bb s-d9a95257">
                      <span className="s-1f48e7a1">
                        <strong>{r.name}</strong> <small className="u-muted">({r.branch})</small>
                      </span>
                      <strong className="s-b62856e7">{fmtSize(r.bytes)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      ) : <p className="u-muted">Scanning laptop disk…</p>}
    </div>
  )
}
