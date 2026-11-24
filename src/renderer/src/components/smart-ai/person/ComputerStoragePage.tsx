import React, { useEffect, useState } from 'react'
import type { LaptopStorageReport } from '../../../../../shared/laptop'
import { card, muted } from './ui'

const fmtSize = (b: number): string => {
  if (b >= 1e9) return `${(b / 1e9).toFixed(2)} GB`
  if (b >= 1e6) return `${(b / 1e6).toFixed(1)} MB`
  if (b >= 1e3) return `${(b / 1e3).toFixed(0)} KB`
  return `${b} B`
}

const barTone = (pct: number): string => (pct >= 90 ? '#ef4444' : pct >= 75 ? '#f59e0b' : '#10b981')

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
      <header style={{ ...card, background: 'linear-gradient(135deg, rgba(16,185,129,0.14), rgba(15,23,42,0.9))', border: '1px solid rgba(16,185,129,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 30px)', fontWeight: 800 }}>💾 Space & Disk Analysis</h1>
          <p style={{ margin: '4px 0 0', color: '#cbd5e1', fontSize: 13 }}>System disks, Hermes/OpenClaw/agent folders, Downloads, Git repos, caches & NVIDIA NIM insights.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => void load(true)} disabled={loading} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.06)', color: '#f8fafc', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
            {loading ? 'Scanning…' : '🔄 Rescan'}
          </button>
          <button type="button" onClick={() => void runAi()} disabled={aiBusy || !report} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid rgba(139,92,246,0.5)', background: 'rgba(139,92,246,0.2)', color: '#f8fafc', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
            {aiBusy ? 'Analyzing…' : '🤖 Analyze with NVIDIA NIM'}
          </button>
          <button type="button" onClick={() => void cleanCaches()} disabled={!report || report.totalCleanableBytes === 0} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid rgba(16,185,129,0.5)', background: 'rgba(16,185,129,0.2)', color: '#f8fafc', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
            🧹 Clean Safe Caches ({report ? fmtSize(report.totalCleanableBytes) : '—'})
          </button>
        </div>
      </header>

      {cleanMsg ? <div style={{ ...card, borderColor: 'rgba(16,185,129,0.45)', color: '#86efac', fontSize: 13 }}>{cleanMsg}</div> : null}
      {aiText ? (
        <section style={{ ...card, borderColor: 'rgba(139,92,246,0.4)', background: 'rgba(30,27,75,0.35)' }}>
          <h3 style={{ margin: 0, fontSize: 16, color: '#c4b5fd' }}>🤖 NVIDIA NIM Storage Analysis</h3>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 13, color: '#e2e8f0', lineHeight: 1.55 }}>{aiText}</pre>
        </section>
      ) : null}

      {report ? (
        <>
          <section style={card}>
            <h3 style={{ margin: 0, fontSize: 17 }}>System Disks & Partitions</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
              {report.disks.map((d) => (
                <div key={d.mount} style={{ padding: 14, borderRadius: 10, background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(255,255,255,0.08)', display: 'grid', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <strong>{d.mount}</strong>
                    <span style={{ color: barTone(d.pct), fontWeight: 700 }}>{d.pct}% used</span>
                  </div>
                  <div style={{ height: 8, borderRadius: 99, background: 'rgba(255,255,255,0.08)' }}>
                    <div style={{ width: `${Math.min(100, d.pct)}%`, height: '100%', borderRadius: 99, background: barTone(d.pct) }} />
                  </div>
                  <div style={{ fontSize: 12, color: muted }}>{fmtSize(d.used)} used of {fmtSize(d.size)} · {fmtSize(d.avail)} free</div>
                </div>
              ))}
            </div>
          </section>

          <section style={card}>
            <h3 style={{ margin: 0, fontSize: 17 }}>Top Space Consumers (Agents, Downloads, Caches & Folders)</h3>
            <div style={{ display: 'grid', gap: 10 }}>
              {report.consumers.map((c) => (
                <div key={c.path} style={{ display: 'grid', gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span>{c.label} <small style={{ color: muted }}>({c.path})</small></span>
                    <strong>{fmtSize(c.bytes)}</strong>
                  </div>
                  <div style={{ height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.07)' }}>
                    <div style={{ width: `${Math.max(2, Math.round((c.bytes / maxConsumer) * 100))}%`, height: '100%', borderRadius: 99, background: c.category === 'agent' ? '#38bdf8' : c.category === 'cache' ? '#f59e0b' : '#8b5cf6' }} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 18 }}>
            <section style={card}>
              <h3 style={{ margin: 0, fontSize: 17 }}>Downloads ({fmtSize(report.totalDownloadsBytes)})</h3>
              {report.downloads.length === 0 ? <p style={{ color: muted, margin: 0 }}>Downloads folder is empty.</p> : (
                <div style={{ display: 'grid', gap: 8, maxHeight: 320, overflow: 'auto' }}>
                  {report.downloads.slice(0, 15).map((d) => (
                    <div key={d.path} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 12.5, padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</span>
                      <strong style={{ flexShrink: 0 }}>{fmtSize(d.bytes)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section style={card}>
              <h3 style={{ margin: 0, fontSize: 17 }}>Downloaded Git Repos ({report.repos.length} · {fmtSize(report.totalReposBytes)})</h3>
              {report.repos.length === 0 ? <p style={{ color: muted, margin: 0 }}>No Git repositories found.</p> : (
                <div style={{ display: 'grid', gap: 8, maxHeight: 320, overflow: 'auto' }}>
                  {report.repos.map((r) => (
                    <div key={r.path} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 12.5, padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        <strong>{r.name}</strong> <small style={{ color: muted }}>({r.branch})</small>
                      </span>
                      <strong style={{ flexShrink: 0 }}>{fmtSize(r.bytes)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      ) : <p style={{ color: muted }}>Scanning laptop disk…</p>}
    </div>
  )
}
