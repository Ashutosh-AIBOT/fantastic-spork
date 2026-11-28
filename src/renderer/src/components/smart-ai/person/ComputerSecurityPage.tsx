import React, { useEffect, useState } from 'react'
import type { LaptopSecurityReport } from '../../../../../shared/laptop'

const fmtSize = (b: number): string => (b >= 1e9 ? `${(b / 1e9).toFixed(2)} GB` : `${(b / 1e6).toFixed(1)} MB`)

/** Security & Repos page: open listening ports, firewall/SSH posture, failed services, Git repo status & NVIDIA NIM audit. */
export function ComputerSecurityPage(): React.JSX.Element {
  const [report, setReport] = useState<LaptopSecurityReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [aiText, setAiText] = useState<string | null>(null)
  const [aiBusy, setAiBusy] = useState(false)

  const load = async (): Promise<void> => {
    setLoading(true)
    try {
      const r = await window.api.collections.laptopSecurity()
      if (r.ok) setReport(r.value)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  const runAi = async (): Promise<void> => {
    setAiBusy(true)
    try {
      const r = await window.api.collections.laptopAnalyze('security')
      if (r.ok) setAiText(r.value)
    } finally {
      setAiBusy(false)
    }
  }

  return (
    <div data-testid="computer-security-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 18 }}>
      <header className="u-card u-wash-bad u-bd-bad-soft page-header" style={{ flexWrap: 'wrap' }}>
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /></svg>
        </span>
        <div style={{ flex: '1 1 220px', minWidth: 0 }}>
          <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 28px)', fontWeight: 600 }}>Security & Repos</h1>
          <p className="u-sec" style={{ margin: '2px 0 0', fontSize: 13 }}>Open listening ports, firewall & SSH status, running/failed services, and local Git repositories.</p>
        </div>
        <div className="actions" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => void load()} disabled={loading} className="u-bd-strong u-hover u-text" style={{ padding: '8px 14px', borderRadius: 8, fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
            {loading ? 'Checking…' : '🔄 Refresh'}
          </button>
          <button type="button" onClick={() => void runAi()} disabled={aiBusy || !report} className="u-bd-accent-soft u-accent-soft u-text" style={{ padding: '8px 14px', borderRadius: 8, fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
            {aiBusy ? 'Auditing…' : '🤖 Security Audit with NVIDIA NIM'}
          </button>
        </div>
      </header>

      {aiText ? (
        <section className="u-card u-bdc-accent u-wash-accent">
          <h3 className="u-accent" style={{ margin: 0, fontSize: 16 }}>🤖 NVIDIA NIM Security Audit</h3>
          <pre className="u-sec" style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 13, lineHeight: 1.55 }}>{aiText}</pre>
        </section>
      ) : null}

      {report ? (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            {[
              { label: 'Exposed Ports (0.0.0.0)', value: String(report.exposedCount), color: report.exposedCount > 0 ? 'var(--warning)' : 'var(--success)' },
              { label: 'Localhost Ports', value: String(report.localOnlyCount), color: 'var(--text)' },
              { label: 'Firewall (UFW)', value: report.firewall.active ? 'Active' : 'Inactive / Unknown', color: report.firewall.active ? 'var(--success)' : 'var(--warning)' },
              { label: 'SSH Service', value: report.sshStatus, color: 'var(--text)' },
              { label: 'Git Repos', value: String(report.repos.length), color: 'var(--accent-text)' }
            ].map((s) => (
              <div key={s.label} className="u-card" style={{ padding: '12px 16px' }}>
                <div className="u-muted" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '.06em' }}>{s.label}</div>
                <div className="u-dyn-fg" style={{ fontSize: 18, fontWeight: 800, '--dyn-fg': s.color, marginTop: 4 }}>{s.value}</div>
              </div>
            ))}
          </div>

          <section className="u-card">
            <h3 style={{ margin: 0, fontSize: 17 }}>Security Findings</h3>
            <div style={{ display: 'grid', gap: 6 }}>
              {report.findings.map((f, i) => (
                <div key={i} className="u-dyn-fg" style={{ fontSize: 13, '--dyn-fg': f.level === 'bad' ? 'var(--danger)' : f.level === 'warn' ? 'var(--warning)' : 'var(--success)' }}>
                  {f.level === 'ok' ? '✓' : '!'} {f.text}
                </div>
              ))}
            </div>
          </section>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 18 }}>
            <section className="u-card">
              <h3 style={{ margin: 0, fontSize: 17 }}>Open Listening Ports ({report.ports.length})</h3>
              <div style={{ display: 'grid', gap: 6, maxHeight: 340, overflow: 'auto' }}>
                {report.ports.map((p) => (
                  <div key={`${p.protocol}-${p.bind}-${p.port}`} className="u-bb" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, padding: '6px 0' }}>
                    <span><strong>:{p.port}</strong> ({p.protocol}) · {p.process}</span>
                    <span className={[(p.exposed ? 'u-wash-warn' : 'u-wash-ok'), (p.exposed ? 'u-warn' : 'u-ok')].filter(Boolean).join(' ')} style={{ fontSize: 11, padding: '2px 8px', borderRadius: 99 }}>
                      {p.exposed ? `Exposed (${p.bind})` : `Local (${p.bind})`}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="u-card">
              <h3 style={{ margin: 0, fontSize: 17 }}>Local Git Repositories ({report.repos.length})</h3>
              <div style={{ display: 'grid', gap: 6, maxHeight: 340, overflow: 'auto' }}>
                {report.repos.map((r) => (
                  <div key={r.path} className="u-bb" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, fontSize: 12.5, padding: '6px 0' }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      <strong>{r.name}</strong> <small className="u-muted">· {r.branch} · {fmtSize(r.bytes)}</small>
                    </span>
                    <span className={[(r.dirtyCount > 0 ? 'u-wash-warn' : 'u-wash-ok'), (r.dirtyCount > 0 ? 'u-warn' : 'u-ok')].filter(Boolean).join(' ')} style={{ fontSize: 11, padding: '2px 8px', borderRadius: 99, flexShrink: 0 }}>
                      {r.dirtyCount > 0 ? `${r.dirtyCount} uncommitted` : 'Clean'}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      ) : <p className="u-muted">Checking ports and security…</p>}
    </div>
  )
}
