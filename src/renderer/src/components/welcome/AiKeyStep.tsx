import React, { useEffect, useState } from 'react'
import { useWelcomeUi } from './use-welcome'

/** Step 5 (optional): the AI key. Says whether one is already set (for example from .env) without ever showing it. */
export function AiKeyStep(): React.JSX.Element {
  const set = useWelcomeUi((s) => s.set)
  const [hasKey, setHasKey] = useState<boolean | null>(null)
  const [key, setKey] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { void window.api.dashboard.getAiSettings().then((v) => setHasKey(v.global.hasKey)).catch(() => setHasKey(false)) }, [])
  const next = (): void => set({ tail: 'done' })
  const save = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!key.trim()) { next(); return }
    setBusy(true)
    try { await window.api.dashboard.saveAiSettings({ apiKey: key.trim() }); next() } catch (err) { setError(err instanceof Error ? err.message : 'Could not save the key.') } finally { setBusy(false) }
  }
  return (
    <div className="welcome-card" data-testid="welcome-ai">
      <h2>AI key</h2>
      <p className="welcome-lead">Optional. It lets the dashboard write summaries and replies.</p>
      {hasKey ? <p className="welcome-note" role="status" data-testid="welcome-ai-set">An AI key is already set up. You can replace it below, or continue.</p> : null}
      <form onSubmit={(e) => void save(e)} className="welcome-form">
        <label>NVIDIA NIM API key
          <input type="password" autoComplete="off" value={key} aria-label="AI key" onChange={(e) => { setKey(e.target.value); setError(null) }} />
        </label>
        {error ? <p role="alert" className="welcome-error">{error}</p> : null}
        <div className="welcome-actions">
          <button type="button" className="welcome-secondary" data-testid="welcome-ai-skip" onClick={next}>{hasKey ? 'Continue' : 'Skip for now'}</button>
          <button type="submit" className="welcome-primary" disabled={busy || key.trim().length === 0}>{busy ? 'Saving…' : 'Save key'}</button>
        </div>
      </form>
    </div>
  )
}
