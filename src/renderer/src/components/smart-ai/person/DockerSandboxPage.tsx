import React, { useEffect, useState } from 'react'
import type { DockerSandboxItem } from '../../../../../shared/laptop'
import { card, muted } from './ui'

export function DockerSandboxPage(): React.JSX.Element {
  const [repoUrl, setRepoUrl] = useState('')
  const [items, setItems] = useState<DockerSandboxItem[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = async (): Promise<void> => {
    const res = await window.api.collections.laptopSandboxList()
    if (res.ok) setItems(res.value)
    else setError(res.error)
  }

  useEffect(() => {
    const fn = window.api?.collections?.laptopSandboxList
    if (typeof fn !== 'function') return
    void fn().then((res) => {
      if (res.ok) setItems(res.value)
      else setError(res.error)
    })
  }, [])

  const runSandbox = async (): Promise<void> => {
    if (!repoUrl.trim()) return
    setBusy(true)
    setError(null)
    try {
      const res = await window.api.collections.laptopSandboxRun({ repoUrl: repoUrl.trim() })
      if (res.ok) {
        setRepoUrl('')
        await load()
      } else {
        setError(res.error)
      }
    } finally {
      setBusy(false)
    }
  }

  const promote = async (id: string): Promise<void> => {
    setError(null)
    const res = await window.api.collections.laptopSandboxPromote({ id, approved: true })
    if (res.ok) await load()
    else setError(res.error)
  }

  const discard = async (id: string): Promise<void> => {
    setError(null)
    const res = await window.api.collections.laptopSandboxDiscard(id)
    if (res.ok) await load()
    else setError(res.error)
  }

  return (
    <div data-testid="docker-sandbox-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 16 }}>
      <header style={{ ...card, background: 'linear-gradient(135deg, rgba(56,189,248,0.14), rgba(15,23,42,0.9))', border: '1px solid rgba(56,189,248,0.35)', display: 'grid', gap: 10 }}>
        <div>
          <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 30px)', fontWeight: 800 }}>🐳 Docker Sandbox</h1>
          <p style={{ margin: '4px 0 0', color: '#cbd5e1', fontSize: 13 }}>Isolated quarantine (<code>--network none --cap-drop=ALL --read-only --memory=1536m --cpus=2.0 --pids-limit=128 --user 1000:1000</code>). Explicit approval required to promote.</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input type="text" data-testid="sandbox-url-input" value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} placeholder="https://github.com/owner/repo" style={{ flex: 1, padding: '8px 10px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(15,23,42,0.75)', color: '#f8fafc', fontSize: 12.5 }} />
          <button type="button" data-testid="sandbox-run-btn" disabled={busy || !repoUrl.trim()} onClick={() => void runSandbox()} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid rgba(56,189,248,0.5)', background: 'rgba(56,189,248,0.16)', color: '#e0f2fe', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
            {busy ? 'Quarantining…' : 'Clone & Sandbox'}
          </button>
        </div>
      </header>

      {error ? <div style={{ ...card, borderColor: 'rgba(239,68,68,0.5)', color: '#fca5a5', fontSize: 13 }}>{error}</div> : null}

      <section style={{ ...card, display: 'grid', gap: 10 }}>
        <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Quarantine & Approval Queue ({items.length})</h2>
        {items.length === 0 ? (
          <p style={{ margin: 0, color: muted, fontSize: 13 }}>No repos in quarantine. Submit a GitHub URL above to clone into <code>~/.cosmic-security/quarantine/</code>.</p>
        ) : items.map((item) => (
          <div key={item.id} data-testid={`sandbox-item-${item.id}`} style={{ padding: 10, borderRadius: 8, background: 'rgba(15,23,42,0.65)', border: '1px solid rgba(255,255,255,0.08)', display: 'grid', gap: 6, fontSize: 12.5 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <strong>{item.repoName} <span style={{ color: item.status === 'passed' ? '#86efac' : item.status === 'blocked' ? '#fca5a5' : '#93c5fd' }}>[{item.status.toUpperCase()}]</span></strong>
              <span style={{ color: muted, fontSize: 11.5 }}>Disk free: {item.diskFreeMiB ?? '—'} MiB {item.lowDiskWarning ? '⚠️ LOW DISK' : ''}</span>
            </div>
            <div style={{ color: muted, fontSize: 11.5 }}>{item.quarantinePath}</div>
            {item.sandboxOutput ? <pre style={{ margin: 0, padding: 6, borderRadius: 6, background: 'rgba(2,6,23,0.7)', fontSize: 11, overflow: 'auto', maxHeight: 120 }}>{item.sandboxOutput}</pre> : null}
            <div style={{ display: 'flex', gap: 8 }}>
              {item.status === 'passed' ? (
                <button type="button" data-testid={`sandbox-approve-${item.id}`} onClick={() => void promote(item.id)} style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid rgba(16,185,129,0.5)', background: 'rgba(16,185,129,0.16)', color: '#86efac', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}>
                  Approve & Promote to Creator-Workshop
                </button>
              ) : null}
              {item.status !== 'promoted' ? (
                <button type="button" data-testid={`sandbox-discard-${item.id}`} onClick={() => void discard(item.id)} style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid rgba(239,68,68,0.4)', background: 'rgba(239,68,68,0.12)', color: '#fca5a5', fontSize: 11.5, cursor: 'pointer' }}>
                  Discard
                </button>
              ) : <span style={{ color: '#86efac', fontSize: 11.5 }}>Promoted → {item.promotedPath}</span>}
            </div>
          </div>
        ))}
      </section>
    </div>
  )
}
