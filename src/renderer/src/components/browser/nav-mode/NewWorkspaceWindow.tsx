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
      <div role="dialog" aria-modal="true" aria-label={`New ${noun}`} data-testid="new-workspace-window" style={{ width: 'min(860px, 94vw)', background: 'var(--surface-1)', border: '1px solid var(--border)', borderRadius: 16, boxShadow: 'var(--shadow-lg)', color: 'var(--text)', overflow: 'hidden' }}>
        <header style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '18px 24px', borderBottom: '1px solid var(--border)' }}>
          <span style={{ width: 42, height: 42, display: 'grid', placeItems: 'center', fontSize: 20, borderRadius: 10, background: 'color-mix(in srgb, var(--accent) 20%, transparent)', border: '1px solid color-mix(in srgb, var(--accent) 40%, transparent)' }} aria-hidden="true">🏢</span>
          <div style={{ flex: 1 }}><h3 style={{ margin: 0, fontSize: 18 }}>New {noun}</h3><p style={{ margin: '3px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>Give it a name. You can create more any time.</p></div>
          <button type="button" onClick={onClose} aria-label="Close" style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: 18, cursor: 'pointer' }}>✕</button>
        </header>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 1fr)' }}>
          <section style={{ padding: '22px 24px', borderRight: '1px solid var(--border)', background: 'var(--surface-1)' }}><WorkspaceInfo /></section>
          <form onSubmit={(e) => void submit(e)} style={{ padding: '22px 24px', display: 'grid', gap: 14, alignContent: 'start' }} data-testid="new-workspace-form">
            <label style={{ display: 'grid', gap: 7, fontSize: 13, fontWeight: 600 }}>{nameLabel}
              <input autoFocus value={name} maxLength={80} aria-label={nameLabel} placeholder="e.g. Acme Studio" onChange={(e) => { setName(e.target.value); setError(null) }} style={field} />
            </label>
            {error ? <p role="alert" style={{ margin: 0, color: 'var(--danger)', fontSize: 13 }}>{error}</p> : null}
            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>After you create it, it becomes your current working space.</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end', paddingTop: 12, borderTop: '1px solid var(--border)' }}>
              {!name.trim() ? <span data-testid="new-workspace-hint" style={{ marginRight: 'auto', fontSize: 12, color: 'var(--warning)' }}>Type a name to continue.</span> : null}
              <button type="button" className="cosmic-btn-secondary" style={{ width: 'auto', padding: '9px 18px' }} onClick={onClose}>Cancel</button>
              <button type="submit" className="cosmic-btn-primary" data-testid="new-workspace-submit" disabled={busy || !name.trim()} style={{ width: 'auto', padding: '9px 22px', opacity: busy || !name.trim() ? 0.55 : 1 }}>{busy ? 'Creating…' : 'Create working space'}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
