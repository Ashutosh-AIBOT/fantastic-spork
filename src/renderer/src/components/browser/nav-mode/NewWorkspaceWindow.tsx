import React, { useEffect, useState } from 'react'
import { WorkspaceInfo } from './WorkspaceInfo'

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
      <div role="dialog" aria-modal="true" aria-label={`New ${noun}`} data-testid="new-workspace-window" className="u-s1 u-bd u-sh-lg u-text s-7ae3b7ff">
        <header className="u-bb s-1334d35f">
          <span className="u-wash-accent u-bd-accent-soft s-c2585429" aria-hidden="true">🏢</span>
          <div className="s-634a28be"><h3 className="s-5ba2618a">New {noun}</h3><p className="u-muted s-4d9583f3">Give it a name. You can create more any time.</p></div>
          <button type="button" onClick={onClose} aria-label="Close" className="u-clear u-bd-0 u-muted s-4f9f6157">✕</button>
        </header>
        <div className="s-08de9501">
          <section className="u-br u-s1 s-fddca01e"><WorkspaceInfo /></section>
          <form onSubmit={(e) => void submit(e)} className="s-6f9f1254" data-testid="new-workspace-form">
            <label className="s-6bc80a83">{nameLabel}
              <input autoFocus value={name} maxLength={80} aria-label={nameLabel} placeholder="e.g. Acme Studio" onChange={(e) => { setName(e.target.value); setError(null) }} className="u-input" />
            </label>
            {error ? <p role="alert" className="u-bad s-9b0c8c0a">{error}</p> : null}
            <p className="u-muted s-d9037144">After you create it, it becomes your current working space.</p>
            <div className="u-bt s-79435e17">
              {!name.trim() ? <span data-testid="new-workspace-hint" className="u-warn s-105a791d">Type a name to continue.</span> : null}
              <button type="button" className="cosmic-btn-secondary s-86ca1bc1" onClick={onClose}>Cancel</button>
              <button type="submit" className="cosmic-btn-primary" data-testid="new-workspace-submit" disabled={busy || !name.trim()} style={{ width: 'auto', padding: '9px 22px', opacity: busy || !name.trim() ? 0.55 : 1 }}>{busy ? 'Creating…' : 'Create working space'}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
