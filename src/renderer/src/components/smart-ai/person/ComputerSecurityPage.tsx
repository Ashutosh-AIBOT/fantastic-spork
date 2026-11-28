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
    <div data-testid="computer-security-page" className="s-549cf686">
      <header className="u-card u-wash-bad u-bd-bad-soft page-header s-8d25effd">
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /></svg>
        </span>
        <div className="s-76cb05bf">
          <h1 data-testid="page-title" className="s-febf4dca">Security & Repos</h1>
          <p className="u-sec s-dbbc2377">Open listening ports, firewall & SSH status, running/failed services, and local Git repositories.</p>
        </div>
        <div className="actions s-aea80b72">
          <button type="button" onClick={() => void load()} disabled={loading} className="u-bd-strong u-hover u-text s-3258c99d">
            {loading ? 'Checking…' : '🔄 Refresh'}
          </button>
          <button type="button" onClick={() => void runAi()} disabled={aiBusy || !report} className="u-bd-accent-soft u-accent-soft u-text s-65eba277">
            {aiBusy ? 'Auditing…' : '🤖 Security Audit with NVIDIA NIM'}
          </button>
        </div>
      </header>

      {aiText ? (
        <section className="u-card u-bdc-accent u-wash-accent">
          <h3 className="u-accent s-52448751">🤖 NVIDIA NIM Security Audit</h3>
          <pre className="u-sec s-4a7a7f90">{aiText}</pre>
        </section>
      ) : null}

      {report ? (
        <>
          <div className="s-35741169">
            {[
              { label: 'Exposed Ports (0.0.0.0)', value: String(report.exposedCount), color: report.exposedCount > 0 ? 'var(--warning)' : 'var(--success)' },
              { label: 'Localhost Ports', value: String(report.localOnlyCount), color: 'var(--text)' },
              { label: 'Firewall (UFW)', value: report.firewall.active ? 'Active' : 'Inactive / Unknown', color: report.firewall.active ? 'var(--success)' : 'var(--warning)' },
              { label: 'SSH Service', value: report.sshStatus, color: 'var(--text)' },
              { label: 'Git Repos', value: String(report.repos.length), color: 'var(--accent-text)' }
            ].map((s) => (
              <div key={s.label} className="u-card s-9c57184b">
                <div className="u-muted s-338ea2e9">{s.label}</div>
                <div className="u-dyn-fg" style={{ fontSize: 18, fontWeight: 800, '--dyn-fg': s.color, marginTop: 4 }}>{s.value}</div>
              </div>
            ))}
          </div>

          <section className="u-card">
            <h3 className="s-a270944d">Security Findings</h3>
            <div className="s-9dde1686">
              {report.findings.map((f, i) => (
                <div key={i} className="u-dyn-fg" style={{ fontSize: 13, '--dyn-fg': f.level === 'bad' ? 'var(--danger)' : f.level === 'warn' ? 'var(--warning)' : 'var(--success)' }}>
                  {f.level === 'ok' ? '✓' : '!'} {f.text}
                </div>
              ))}
            </div>
          </section>

          <div className="s-348157a3">
            <section className="u-card">
              <h3 className="s-a270944d">Open Listening Ports ({report.ports.length})</h3>
              <div className="s-71f92b85">
                {report.ports.map((p) => (
                  <div key={`${p.protocol}-${p.bind}-${p.port}`} className="u-bb s-d910b13f">
                    <span><strong>:{p.port}</strong> ({p.protocol}) · {p.process}</span>
                    <span className={[(p.exposed ? 'u-wash-warn' : 'u-wash-ok'), (p.exposed ? 'u-warn' : 'u-ok')].filter(Boolean).join(' ')} style={{ fontSize: 11, padding: '2px 8px', borderRadius: 99 }}>
                      {p.exposed ? `Exposed (${p.bind})` : `Local (${p.bind})`}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="u-card">
              <h3 className="s-a270944d">Local Git Repositories ({report.repos.length})</h3>
              <div className="s-71f92b85">
                {report.repos.map((r) => (
                  <div key={r.path} className="u-bb s-c0f6adc2">
                    <span className="s-1f48e7a1">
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
