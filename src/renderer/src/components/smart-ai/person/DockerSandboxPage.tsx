import React, { useEffect, useState } from 'react'
import type { DockerSandboxItem } from '../../../../../shared/laptop'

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
    <div data-testid="docker-sandbox-page" className="s-38adf837">
      <header className="u-card u-wash-info u-bd-info-soft s-5f73fd35">
        <div className="page-header">
          <span className="icon-tile" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /></svg>
          </span>
          <div className="s-6c9f0cb1">
            <h1 data-testid="page-title" className="s-febf4dca">Docker Sandbox</h1>
            <p className="u-sec s-dbbc2377">Isolated quarantine (<code>--network none --cap-drop=ALL --read-only --memory=1536m --cpus=2.0 --pids-limit=128 --user 1000:1000</code>). Explicit approval required to promote.</p>
          </div>
        </div>
        <div className="s-b9b7b537">
          <input type="text" data-testid="sandbox-url-input" value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} placeholder="https://github.com/owner/repo" className="u-bd-strong u-field u-text s-57859b26" />
          <button type="button" data-testid="sandbox-run-btn" disabled={busy || !repoUrl.trim()} onClick={() => void runSandbox()} className="u-bd-info-soft u-wash-info u-info s-65eba277">
            {busy ? 'Quarantining…' : 'Clone & Sandbox'}
          </button>
        </div>
      </header>

      {error ? <div className="u-card u-bdc-bad u-bad s-a5418807">{error}</div> : null}

      <section className="u-card s-5f73fd35">
        <h2 className="s-20578ec9">Quarantine & Approval Queue ({items.length})</h2>
        {items.length === 0 ? (
          <p className="u-muted s-9b0c8c0a">No repos in quarantine. Submit a GitHub URL above to clone into <code>~/.cosmic-security/quarantine/</code>.</p>
        ) : items.map((item) => (
          <div key={item.id} data-testid={`sandbox-item-${item.id}`} className="u-s2 u-bd s-054eb775">
            <div className="s-55c0ab4c">
              <strong>{item.repoName} <span className="u-dyn-fg" style={{ '--dyn-fg': item.status === 'passed' ? 'var(--success)' : item.status === 'blocked' ? 'var(--danger)' : 'var(--info)' }}>[{item.status.toUpperCase()}]</span></strong>
              <span className="u-muted s-957b2af2">Disk free: {item.diskFreeMiB ?? '—'} MiB {item.lowDiskWarning ? '⚠️ LOW DISK' : ''}</span>
            </div>
            <div className="u-muted s-957b2af2">{item.quarantinePath}</div>
            {item.sandboxOutput ? <pre className="u-s1 u-bd s-0c3dc639">{item.sandboxOutput}</pre> : null}
            <div className="s-b9b7b537">
              {item.status === 'passed' ? (
                <button type="button" data-testid={`sandbox-approve-${item.id}`} onClick={() => void promote(item.id)} className="u-bd-ok-soft u-wash-ok u-ok s-2424daee">
                  Approve & Promote to Creator-Workshop
                </button>
              ) : null}
              {item.status !== 'promoted' ? (
                <button type="button" data-testid={`sandbox-discard-${item.id}`} onClick={() => void discard(item.id)} className="u-bd-bad-soft u-wash-bad u-bad s-a84359a0">
                  Discard
                </button>
              ) : <span className="u-ok s-957b2af2">Promoted → {item.promotedPath}</span>}
            </div>
          </div>
        ))}
      </section>
    </div>
  )
}
