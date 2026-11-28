import React, { useCallback, useEffect, useState } from 'react'
import type { RepoName, SourceView } from '../../../../shared/toolbox'

const NAMES: Record<RepoName, string> = { 'public-apis': 'public-apis', 'awesome-mcp-servers': 'awesome-mcp-servers', 'open-connector': 'open-connector' }
const RISK: Record<string, string> = { low: 'var(--success)', medium: 'var(--warning)', high: 'var(--danger)' }
const MARK: Record<string, string> = { pass: '✓', warn: '!', fail: '✗' }

/** Where a list comes from: the GitHub repo, the version in use, the safety checks of the newest download, and the buttons to check and (after your yes) use it. */
export function SourcePanel({ name, onChanged }: { name: RepoName; onChanged?: () => void }): React.JSX.Element {
  const [v, setV] = useState<SourceView | null>(null); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(''); const [confirm, setConfirm] = useState(false); const [open, setOpen] = useState(false)
  const call = useCallback((req: { action: 'list' | 'check' | 'approve' | 'rollback'; confirmLicense?: boolean }) => {
    setBusy(true); setMsg('')
    void window.api.collections.toolboxUpdate({ ...req, name }).then((r) => { if (r.ok) { setV(r.value.find((x) => x.name === name) ?? null); if (req.action === 'approve' || req.action === 'rollback') onChanged?.() } else setMsg(r.error) }).catch((e: unknown) => setMsg(String(e))).finally(() => setBusy(false))
  }, [name, onChanged])
  useEffect(() => { call({ action: 'list' }) }, [call])
  const inUse = v?.inUseSha ? v.inUseSha.slice(0, 8) : 'none yet'
  return (
    <div data-testid={`source-${name}`} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: '8px 10px', fontSize: 12, display: 'grid', gap: 6, background: 'var(--surface-1)' }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <b>Source: github.com/{name === 'public-apis' ? 'public-apis' : name === 'awesome-mcp-servers' ? 'punkpeye' : 'oomol-lab'}/{NAMES[name]}</b>
        <span data-testid="source-inuse" style={{ color: 'var(--text-muted)' }}>in use: {inUse}</span>
        {v?.checkedAt ? <span style={{ color: RISK[v.risk] }} data-testid="source-risk">newest {v.sha.slice(0, 8)} · risk {v.risk}</span> : <span style={{ color: 'var(--text-muted)' }}>not checked yet</span>}
        <button type="button" className="pa-info-btn" data-testid="source-check" disabled={busy} onClick={() => call({ action: 'check' })}>{busy ? 'Working…' : 'Download and check'}</button>
        {v?.checkedAt && v.status !== 'in-use' ? <button type="button" className="pa-info-btn" data-testid="source-approve" disabled={busy || !v.ok || (v.needsLicenseConfirm && !confirm)} onClick={() => call({ action: 'approve', confirmLicense: confirm })}>Approve and use</button> : null}
        {v?.inUseSha ? <button type="button" className="pa-info-btn" data-testid="source-rollback" disabled={busy} onClick={() => call({ action: 'rollback' })}>Go back</button> : null}
        {v?.checkedAt ? <button type="button" className="pa-info-btn" onClick={() => setOpen((o) => !o)}>{open ? 'Hide checks' : 'Show checks'}</button> : null}
      </div>
      {v?.needsLicenseConfirm ? <label data-testid="source-license"><input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} /> The licence changed and I read it.</label> : null}
      {msg ? <div data-testid="source-msg" style={{ color: 'var(--danger)' }}>{msg}</div> : null}
      {v?.checkedAt ? <div style={{ color: 'var(--text-muted)' }}>{v.summary}</div> : null}
      {open && v ? <div data-testid="source-checks" style={{ display: 'grid', gap: 2 }}>{v.items.map((i) => <div key={i.id} style={{ color: i.status === 'fail' ? 'var(--danger)' : i.status === 'warn' ? 'var(--warning)' : 'var(--success)' }}>{MARK[i.status]} {i.id}: <span style={{ color: 'var(--text-muted)' }}>{i.detail}</span></div>)}</div> : null}
      <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>Nothing is installed or run: the download is only read as text, scanned, then used as a list after you approve.</div>
    </div>
  )
}
