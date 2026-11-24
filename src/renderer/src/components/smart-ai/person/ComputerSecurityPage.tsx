import React, { useEffect, useState } from 'react'
import type { LaptopSecurityReport } from '../../../../../shared/laptop'
import { card, muted } from './ui'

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
      <header style={{ ...card, background: 'linear-gradient(135deg, rgba(239,68,68,0.14), rgba(15,23,42,0.9))', border: '1px solid rgba(239,68,68,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 30px)', fontWeight: 800 }}>🛡️ Security & Repos</h1>
          <p style={{ margin: '4px 0 0', color: '#cbd5e1', fontSize: 13 }}>Open listening ports, firewall & SSH status, running/failed services, and local Git repositories.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => void load()} disabled={loading} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.06)', color: '#f8fafc', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
            {loading ? 'Checking…' : '🔄 Refresh'}
          </button>
          <button type="button" onClick={() => void runAi()} disabled={aiBusy || !report} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid rgba(139,92,246,0.5)', background: 'rgba(139,92,246,0.2)', color: '#f8fafc', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
            {aiBusy ? 'Auditing…' : '🤖 Security Audit with NVIDIA NIM'}
          </button>
        </div>
      </header>

      {aiText ? (
        <section style={{ ...card, borderColor: 'rgba(139,92,246,0.4)', background: 'rgba(30,27,75,0.35)' }}>
          <h3 style={{ margin: 0, fontSize: 16, color: '#c4b5fd' }}>🤖 NVIDIA NIM Security Audit</h3>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 13, color: '#e2e8f0', lineHeight: 1.55 }}>{aiText}</pre>
        </section>
      ) : null}

      {report ? (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            {[
              { label: 'Exposed Ports (0.0.0.0)', value: String(report.exposedCount), color: report.exposedCount > 0 ? '#fbbf24' : '#86efac' },
              { label: 'Localhost Ports', value: String(report.localOnlyCount), color: '#f8fafc' },
              { label: 'Firewall (UFW)', value: report.firewall.active ? 'Active' : 'Inactive / Unknown', color: report.firewall.active ? '#86efac' : '#fbbf24' },
              { label: 'SSH Service', value: report.sshStatus, color: '#f8fafc' },
              { label: 'Git Repos', value: String(report.repos.length), color: '#c4b5fd' }
            ].map((s) => (
              <div key={s.label} style={{ ...card, padding: '12px 16px' }}>
                <div style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.06em' }}>{s.label}</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: s.color, marginTop: 4 }}>{s.value}</div>
              </div>
            ))}
          </div>

          <section style={card}>
            <h3 style={{ margin: 0, fontSize: 17 }}>Security Findings</h3>
            <div style={{ display: 'grid', gap: 6 }}>
              {report.findings.map((f, i) => (
                <div key={i} style={{ fontSize: 13, color: f.level === 'bad' ? '#fca5a5' : f.level === 'warn' ? '#fde68a' : '#86efac' }}>
                  {f.level === 'ok' ? '✓' : '!'} {f.text}
                </div>
              ))}
            </div>
          </section>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 18 }}>
            <section style={card}>
              <h3 style={{ margin: 0, fontSize: 17 }}>Open Listening Ports ({report.ports.length})</h3>
              <div style={{ display: 'grid', gap: 6, maxHeight: 340, overflow: 'auto' }}>
                {report.ports.map((p) => (
                  <div key={`${p.protocol}-${p.bind}-${p.port}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <span><strong>:{p.port}</strong> ({p.protocol}) · {p.process}</span>
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 99, background: p.exposed ? 'rgba(245,158,11,0.18)' : 'rgba(34,197,94,0.14)', color: p.exposed ? '#fde68a' : '#86efac' }}>
                      {p.exposed ? `Exposed (${p.bind})` : `Local (${p.bind})`}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section style={card}>
              <h3 style={{ margin: 0, fontSize: 17 }}>Local Git Repositories ({report.repos.length})</h3>
              <div style={{ display: 'grid', gap: 6, maxHeight: 340, overflow: 'auto' }}>
                {report.repos.map((r) => (
                  <div key={r.path} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, fontSize: 12.5, padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      <strong>{r.name}</strong> <small style={{ color: muted }}>· {r.branch} · {fmtSize(r.bytes)}</small>
                    </span>
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 99, flexShrink: 0, background: r.dirtyCount > 0 ? 'rgba(245,158,11,0.16)' : 'rgba(34,197,94,0.14)', color: r.dirtyCount > 0 ? '#fde68a' : '#86efac' }}>
                      {r.dirtyCount > 0 ? `${r.dirtyCount} uncommitted` : 'Clean'}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      ) : <p style={{ color: muted }}>Checking ports and security…</p>}
    </div>
  )
}
