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
    <div data-testid="computer-storage-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 18 }}>
      <header className="u-card u-wash-ok u-bd-ok-soft page-header" style={{ flexWrap: 'wrap' }}>
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5" /></svg>
        </span>
        <div style={{ flex: '1 1 220px', minWidth: 0 }}>
          <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 28px)', fontWeight: 600 }}>Space & Disk Analysis</h1>
          <p className="u-sec" style={{ margin: '2px 0 0', fontSize: 13 }}>System disks, Hermes/OpenClaw/agent folders, Downloads, Git repos, caches & NVIDIA NIM insights.</p>
        </div>
        <div className="actions" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => void load(true)} disabled={loading} className="u-bd-strong u-hover u-text" style={{ padding: '8px 14px', borderRadius: 8, fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
            {loading ? 'Scanning…' : '🔄 Rescan'}
          </button>
          <button type="button" onClick={() => void runAi()} disabled={aiBusy || !report} className="u-bd-accent-soft u-accent-soft u-text" style={{ padding: '8px 14px', borderRadius: 8, fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
            {aiBusy ? 'Analyzing…' : '🤖 Analyze with NVIDIA NIM'}
          </button>
          <button type="button" onClick={() => void cleanCaches()} disabled={!report || report.totalCleanableBytes === 0} className="u-bd-ok-soft u-wash-ok u-ok" style={{ padding: '8px 14px', borderRadius: 8, fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
            🧹 Clean Safe Caches ({report ? fmtSize(report.totalCleanableBytes) : '—'})
          </button>
        </div>
      </header>

      {cleanMsg ? <div className="u-card u-bdc-ok u-ok" style={{ fontSize: 13 }}>{cleanMsg}</div> : null}
      {aiText ? (
        <section className="u-card u-bdc-accent u-wash-accent">
          <h3 className="u-accent" style={{ margin: 0, fontSize: 16 }}>🤖 NVIDIA NIM Storage Analysis</h3>
          <pre className="u-sec" style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 13, lineHeight: 1.55 }}>{aiText}</pre>
        </section>
      ) : null}

      {report ? (
        <>
          <section className="u-card">
            <h3 style={{ margin: 0, fontSize: 17 }}>System Disks & Partitions</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
              {report.disks.map((d) => (
                <div key={d.mount} className="u-s2 u-bd" style={{ padding: 14, borderRadius: 10, display: 'grid', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <strong>{d.mount}</strong>
                    <span className="u-dyn-fg" style={{ '--dyn-fg': barTone(d.pct), fontWeight: 700 }}>{d.pct}% used</span>
                  </div>
                  <div className="u-hover" style={{ height: 8, borderRadius: 99 }}>
                    <div className="u-dyn-bg" style={{ width: `${Math.min(100, d.pct)}%`, height: '100%', borderRadius: 99, '--dyn-bg': barTone(d.pct) }} />
                  </div>
                  <div className="u-muted" style={{ fontSize: 12 }}>{fmtSize(d.used)} used of {fmtSize(d.size)} · {fmtSize(d.avail)} free</div>
                </div>
              ))}
            </div>
          </section>

          <section className="u-card">
            <h3 style={{ margin: 0, fontSize: 17 }}>Top Space Consumers (Agents, Downloads, Caches & Folders)</h3>
            <div style={{ display: 'grid', gap: 10 }}>
              {report.consumers.map((c) => (
                <div key={c.path} style={{ display: 'grid', gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span>{c.label} <small className="u-muted">({c.path})</small></span>
                    <strong>{fmtSize(c.bytes)}</strong>
                  </div>
                  <div className="u-hover" style={{ height: 6, borderRadius: 99 }}>
                    <div className="u-dyn-bg" style={{ width: `${Math.max(2, Math.round((c.bytes / maxConsumer) * 100))}%`, height: '100%', borderRadius: 99, '--dyn-bg': c.category === 'agent' ? 'var(--info)' : c.category === 'cache' ? 'var(--warning)' : 'var(--accent)' }} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 18 }}>
            <section className="u-card">
              <h3 style={{ margin: 0, fontSize: 17 }}>Downloads ({fmtSize(report.totalDownloadsBytes)})</h3>
              {report.downloads.length === 0 ? <p className="u-muted" style={{ margin: 0 }}>Downloads folder is empty.</p> : (
                <div style={{ display: 'grid', gap: 8, maxHeight: 320, overflow: 'auto' }}>
                  {report.downloads.slice(0, 15).map((d) => (
                    <div key={d.path} className="u-bb" style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 12.5, padding: '6px 0' }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</span>
                      <strong style={{ flexShrink: 0 }}>{fmtSize(d.bytes)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="u-card">
              <h3 style={{ margin: 0, fontSize: 17 }}>Downloaded Git Repos ({report.repos.length} · {fmtSize(report.totalReposBytes)})</h3>
              {report.repos.length === 0 ? <p className="u-muted" style={{ margin: 0 }}>No Git repositories found.</p> : (
                <div style={{ display: 'grid', gap: 8, maxHeight: 320, overflow: 'auto' }}>
                  {report.repos.map((r) => (
                    <div key={r.path} className="u-bb" style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 12.5, padding: '6px 0' }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        <strong>{r.name}</strong> <small className="u-muted">({r.branch})</small>
                      </span>
                      <strong style={{ flexShrink: 0 }}>{fmtSize(r.bytes)}</strong>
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
