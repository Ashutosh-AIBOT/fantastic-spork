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
      <header style={{ ...card, background: 'color-mix(in srgb, var(--danger) 10%, var(--surface-1))', border: '1px solid color-mix(in srgb, var(--danger) 32%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 30px)', fontWeight: 800 }}>🛡️ Security & Repos</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 13 }}>Open listening ports, firewall & SSH status, running/failed services, and local Git repositories.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => void load()} disabled={loading} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid var(--border-strong)', background: 'var(--hover)', color: 'var(--text)', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
            {loading ? 'Checking…' : '🔄 Refresh'}
          </button>
          <button type="button" onClick={() => void runAi()} disabled={aiBusy || !report} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid color-mix(in srgb, var(--accent) 45%, transparent)', background: 'var(--accent-soft)', color: 'var(--text)', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
            {aiBusy ? 'Auditing…' : '🤖 Security Audit with NVIDIA NIM'}
          </button>
        </div>
      </header>

      {aiText ? (
        <section style={{ ...card, borderColor: 'color-mix(in srgb, var(--accent) 40%, transparent)', background: 'color-mix(in srgb, var(--accent) 8%, var(--surface-1))' }}>
          <h3 style={{ margin: 0, fontSize: 16, color: 'var(--accent-label)' }}>🤖 NVIDIA NIM Security Audit</h3>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>{aiText}</pre>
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
              { label: 'Git Repos', value: String(report.repos.length), color: 'var(--accent-label)' }
            ].map((s) => (
              <div key={s.label} style={{ ...card, padding: '12px 16px' }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.06em' }}>{s.label}</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: s.color, marginTop: 4 }}>{s.value}</div>
              </div>
            ))}
          </div>

          <section style={card}>
            <h3 style={{ margin: 0, fontSize: 17 }}>Security Findings</h3>
            <div style={{ display: 'grid', gap: 6 }}>
              {report.findings.map((f, i) => (
                <div key={i} style={{ fontSize: 13, color: f.level === 'bad' ? 'var(--danger)' : f.level === 'warn' ? 'var(--warning)' : 'var(--success)' }}>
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
                  <div key={`${p.protocol}-${p.bind}-${p.port}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                    <span><strong>:{p.port}</strong> ({p.protocol}) · {p.process}</span>
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 99, background: p.exposed ? 'color-mix(in srgb, var(--warning) 16%, transparent)' : 'color-mix(in srgb, var(--success) 14%, transparent)', color: p.exposed ? 'var(--warning)' : 'var(--success)' }}>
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
                  <div key={r.path} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, fontSize: 12.5, padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      <strong>{r.name}</strong> <small style={{ color: muted }}>· {r.branch} · {fmtSize(r.bytes)}</small>
                    </span>
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 99, flexShrink: 0, background: r.dirtyCount > 0 ? 'color-mix(in srgb, var(--warning) 16%, transparent)' : 'color-mix(in srgb, var(--success) 14%, transparent)', color: r.dirtyCount > 0 ? 'var(--warning)' : 'var(--success)' }}>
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
