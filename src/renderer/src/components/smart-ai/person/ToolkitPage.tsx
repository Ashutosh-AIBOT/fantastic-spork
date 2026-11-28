import React, { useCallback, useEffect, useState } from 'react'
import type { ToolkitItem, ToolkitReport } from '../../../../../shared/toolkit'

type Tier = ToolkitItem['tier']
const TIERS: ReadonlyArray<{ id: Tier; title: string; blurb: string }> = [
  { id: 'core', title: 'Core', blurb: 'Used by every scan.' },
  { id: 'recommended', title: 'Recommended', blurb: 'Each adds a whole scanning engine.' },
  { id: 'optional', title: 'Optional', blurb: 'Specialists for deeper or rarer checks.' }
]

function ToolRow({ t }: { t: ToolkitItem }): React.JSX.Element {
  const [copied, setCopied] = useState(false)
  const copy = (): void => {
    if (!t.install) return
    void navigator.clipboard?.writeText(t.install.command).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500) })
  }
  return (
    <div data-testid={`tool-${t.id}`} className="u-bd" style={{ display: 'grid', gap: 4, padding: '8px 10px', borderRadius: 8, fontSize: 13 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <span><span className={[(t.installed ? 'u-ok' : 'u-muted')].filter(Boolean).join(' ')}>{t.installed ? '✓' : '○'}</span> <strong>{t.name}</strong> <span className="u-muted">· {t.purpose}</span></span>
        <span className="u-muted" style={{ fontSize: 12 }}>{t.installed ? (t.version ?? 'installed') : 'not installed'} · {t.licence}</span>
      </div>
      {t.sendsData ? <span data-testid={`sends-${t.id}`} className="u-warn" style={{ fontSize: 12 }}>⚠ Sends data: {t.sendsData}</span> : null}
      {!t.installed && t.install ? (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <code className="u-s2 u-bd" style={{ padding: '4px 8px', borderRadius: 6, fontSize: 12, overflowWrap: 'anywhere' }}>{t.install.command}</code>
          {t.install.source !== 'manual' ? <button type="button" className="u-ghost" data-testid={`copy-${t.id}`} onClick={copy}>{copied ? 'Copied' : 'Copy'}</button> : null}
        </div>
      ) : null}
    </div>
  )
}

/** Which scanners and health tools this computer has, which are missing, and exactly how to install each one. */
export function ToolkitPage(): React.JSX.Element {
  const [r, setR] = useState<ToolkitReport | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(async (force: boolean): Promise<void> => {
    const fn = window.api?.collections?.laptopToolkit
    if (typeof fn !== 'function') return
    setBusy(true)
    try { const res = await fn(force); if (res.ok) setR(res.value); else setErr(res.error) } finally { setBusy(false) }
  }, [])
  useEffect(() => { void load(false) }, [load])

  const here = r?.items.filter((i) => i.availableHere) ?? []
  const missingRecommended = here.filter((i) => i.tier === 'recommended' && !i.installed)
  return (
    <div data-testid="toolkit-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 16 }}>
      <header className="page-header" style={{ flexWrap: 'wrap', gap: 12 }}>
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h16v11H4zM9 8V5h6v3" /></svg>
        </span>
        <div style={{ flex: '1 1 220px', minWidth: 0 }}>
          <h1 style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 28px)', fontWeight: 600 }}>Toolkit</h1>
          <p className="u-muted" style={{ margin: '2px 0 0', fontSize: 13 }} data-testid="toolkit-summary">
            {r ? `${r.host.name} · ${here.filter((i) => i.installed).length} of ${here.length} tools installed${r.host.primaryPkgManager ? ` · commands use ${r.host.primaryPkgManager}` : ''}` : 'Looking for tools…'}
          </p>
        </div>
        <button type="button" className="u-ghost" disabled={busy} onClick={() => void load(true)}>{busy ? 'Checking…' : 'Check again'}</button>
      </header>
      {err ? <div role="alert" className="u-bad">{err}</div> : null}
      {missingRecommended.length ? (
        <section className="u-card u-bdc-warn" data-testid="toolkit-missing">
          <strong>Scans are weaker without: {missingRecommended.map((i) => i.name).join(', ')}</strong>
          <span className="u-muted" style={{ fontSize: 13 }}>Nothing is installed for you — copy a command below into a terminal when you are ready.</span>
        </section>
      ) : null}
      {r ? (
        <section className="u-card" data-testid="toolkit-coverage">
          <strong>Coverage by threat category</strong>
          <div style={{ display: 'grid', gap: 6, gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', fontSize: 12.5 }}>
            {r.coverage.map((c) => <span key={c.category} className="u-dyn-fg" style={{ '--dyn-fg': c.installed === 0 ? 'var(--danger)' : c.installed < c.available / 2 ? 'var(--warning)' : 'var(--success)' }}>{c.category}: {c.installed}/{c.available}</span>)}
          </div>
        </section>
      ) : null}
      {TIERS.map((tier) => {
        const list = here.filter((i) => i.tier === tier.id)
        return list.length ? (
          <section key={tier.id} className="u-card" data-testid={`toolkit-${tier.id}`}>
            <div><strong>{tier.title} ({list.filter((i) => i.installed).length}/{list.length})</strong><div className="u-muted" style={{ fontSize: 12.5 }}>{tier.blurb}</div></div>
            {list.map((t) => <ToolRow key={t.id} t={t} />)}
          </section>
        ) : null
      })}
    </div>
  )
}
