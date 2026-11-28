import React, { useEffect, useState } from 'react'
import { WorkspaceInfo } from './WorkspaceInfo'

const field: React.CSSProperties = { width: '100%', padding: '12px 14px', borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border-strong)', color: 'var(--text)', fontSize: 15, boxSizing: 'border-box' }

/** The one New Working Space window, opened from the navbar dropdown and the account menu: what a working space is on the left, the name on the right. */
export function NewWorkspaceWindow({ onCreate, onClose, noun = 'Working Space' }: { onCreate: (name: string) => Promise<void>; onClose: () => void; noun?: string }): React.JSX.Element {
  const nameLabel = `${noun === 'Working Space' ? 'Working space' : noun} name`
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  // The native Slack / Teams / WhatsApp views draw above the page: hide them while this window is open.
  useEffect(() => { void window.api?.profiles?.setEmbedVisible?.(false); return () => { void window.api?.profiles?.setEmbedVisible?.(true) } }, [])
  useEffect(() => {
    const esc = (e: KeyboardEvent): void => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  const submit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    const clean = name.trim()
    if (!clean) return
    setBusy(true); setError(null)
    try { await onCreate(clean); onClose() } catch (err) { setError(err instanceof Error ? err.message : 'Could not create the working space.') } finally { setBusy(false) }
  }
  return (
    <div className="cosmic-modal-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div role="dialog" aria-modal="true" aria-label={`New ${noun}`} data-testid="new-workspace-window" className="u-s1 u-bd u-sh-lg u-text" style={{ width: 'min(860px, 94vw)', borderRadius: 16, overflow: 'hidden' }}>
        <header className="u-bb" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '18px 24px' }}>
          <span className="u-wash-accent u-bd-accent-soft" style={{ width: 42, height: 42, display: 'grid', placeItems: 'center', fontSize: 20, borderRadius: 10 }} aria-hidden="true">🏢</span>
          <div style={{ flex: 1 }}><h3 style={{ margin: 0, fontSize: 18 }}>New {noun}</h3><p className="u-muted" style={{ margin: '3px 0 0', fontSize: 12.5 }}>Give it a name. You can create more any time.</p></div>
          <button type="button" onClick={onClose} aria-label="Close" className="u-clear u-bd-0 u-muted" style={{ fontSize: 18, cursor: 'pointer' }}>✕</button>
        </header>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 1fr)' }}>
          <section className="u-br u-s1" style={{ padding: '22px 24px' }}><WorkspaceInfo /></section>
          <form onSubmit={(e) => void submit(e)} style={{ padding: '22px 24px', display: 'grid', gap: 14, alignContent: 'start' }} data-testid="new-workspace-form">
            <label style={{ display: 'grid', gap: 7, fontSize: 13, fontWeight: 600 }}>{nameLabel}
              <input autoFocus value={name} maxLength={80} aria-label={nameLabel} placeholder="e.g. Acme Studio" onChange={(e) => { setName(e.target.value); setError(null) }} style={field} />
            </label>
            {error ? <p role="alert" className="u-bad" style={{ margin: 0, fontSize: 13 }}>{error}</p> : null}
            <p className="u-muted" style={{ margin: 0, fontSize: 12 }}>After you create it, it becomes your current working space.</p>
            <div className="u-bt" style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end', paddingTop: 12 }}>
              {!name.trim() ? <span data-testid="new-workspace-hint" className="u-warn" style={{ marginRight: 'auto', fontSize: 12 }}>Type a name to continue.</span> : null}
              <button type="button" className="cosmic-btn-secondary" style={{ width: 'auto', padding: '9px 18px' }} onClick={onClose}>Cancel</button>
              <button type="submit" className="cosmic-btn-primary" data-testid="new-workspace-submit" disabled={busy || !name.trim()} style={{ width: 'auto', padding: '9px 22px', opacity: busy || !name.trim() ? 0.55 : 1 }}>{busy ? 'Creating…' : 'Create working space'}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
