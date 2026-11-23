import React from 'react'
import type { Notebook } from '../shared/types'
import { useStudio } from './store'

/** The notebook's own details: name, topic (used in every instruction), audience, language and the NotebookLM address to open. */
export function NotebookForm({ nb }: { nb: Notebook }): React.JSX.Element {
  const update = useStudio((s) => s.updateNotebook); const remove = useStudio((s) => s.removeNotebook)
  const f = (key: keyof Notebook, label: string, hint = ''): React.JSX.Element => <label>{label}<input aria-label={label} value={String(nb[key] ?? '')} placeholder={hint} onChange={(e) => update(nb.id, { [key]: e.target.value } as Partial<Notebook>)} /></label>
  return (
    <section className="nl-box" aria-label="Notebook details"><h3>Notebook</h3><p className="nl-sub">The topic and audience go into every instruction. After you create the notebook in NotebookLM, paste its address so this desk can open it.</p>
      <div className="nl-grid">{f('name', 'Name')}{f('topic', 'Topic', 'What this notebook is about')}{f('audience', 'Audience', 'Who the content is for')}{f('language', 'Language', 'English')}{f('url', 'NotebookLM address', 'https://notebooklm.google.com/notebook/…')}</div>
      <div className="nl-row" style={{ marginTop: 12 }}><button type="button" className="nl-btn" onClick={() => remove(nb.id)}>Delete this notebook</button></div></section>
  )
}
