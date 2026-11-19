import React, { useEffect, useState } from 'react'
import type { NaukriDraft } from '../../../../../shared/contracts/ipc/naukri-api'

const BADGE: Record<NaukriDraft['source'], string> = { saved: 'your saved answer', profile: 'from your profile', ai: 'written by your AI — check it', missing: 'no answer yet' }

/** The answers drafted for Naukri's questions. You can edit any of them; "Fill" puts them into the Naukri window. It never submits: you press Naukri's own button. */
export function QuestionDrafts({ jobKey }: { jobKey: string }): React.JSX.Element {
  const [drafts, setDrafts] = useState<NaukriDraft[] | null>(null)
  const [filled, setFilled] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => { void window.api?.naukri?.applyDraft(jobKey).then((r) => { if (r?.ok) setDrafts(r.value); else setError(r ? r.error : 'The Naukri service is not available.') }) }, [jobKey])
  if (error) return <p role="alert" className="nk-error">{error}</p>
  if (!drafts) return <p className="nk-note">Drafting answers from your resume and saved answers…</p>
  const edit = (i: number, value: string): void => setDrafts(drafts.map((d, j) => (j === i ? { ...d, value: value || null, source: value ? (d.source === 'missing' ? 'saved' : d.source) : 'missing' } : d)))
  const fill = async (): Promise<void> => { const r = await window.api?.naukri?.applyFill(jobKey, drafts); if (r?.ok) setFilled(r.value); else setError(r ? r.error : 'The Naukri service is not available.') }
  return (
    <div data-testid="naukri-drafts">
      <ul className="nk-toplist">{drafts.map((d, i) => (
        <li key={i}><div style={{ flex: 1 }}><b>{d.label}</b><small>{BADGE[d.source]}{d.options.length ? ` · options: ${d.options.join(' / ')}` : ''}</small>
          <input aria-label={`Answer to ${d.label}`} value={d.value ?? ''} placeholder="Type your answer" onChange={(e) => edit(i, e.target.value)} style={{ width: '100%', marginTop: 4 }} /></div></li>
      ))}</ul>
      <button type="button" className="nk-primary" onClick={() => void fill()}>Fill into the Naukri window</button>
      {filled !== null ? <p className="nk-note">Filled {filled} of {drafts.filter((d) => d.value).length}. Check them in the Naukri window and press Naukri's own button to send.</p> : null}
    </div>
  )
}
