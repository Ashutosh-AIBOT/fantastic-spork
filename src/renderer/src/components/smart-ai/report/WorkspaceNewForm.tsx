import React, { useState } from 'react'
import { ITEM_KINDS, type ItemKind } from '../../../../../shared/workspace'
import { TODAY_PAPER } from '../../../../../shared/workspace-starters'

/** Xomni Workspace → New item: write a note or report by hand (Markdown), or start from the Today newspaper. Saved as the owner's own item, shown in every card. */
export function WorkspaceNewForm({ onSaved }: { onSaved: () => void }): React.JSX.Element {
  const [title, setTitle] = useState(''); const [kind, setKind] = useState<ItemKind>('note'); const [body, setBody] = useState(''); const [error, setError] = useState<string | null>(null)
  const send = async (item: Record<string, unknown>): Promise<void> => {
    const r = await window.api?.collections?.workspaceSave?.(item as never)
    if (r && !r.ok) { setError(r.error); return }
    setError(null); setTitle(''); setBody(''); onSaved()
  }
  const save = (): void => { if (!title.trim()) { setError('Give the item a title.'); return } void send({ title: title.trim(), kind, format: 'md', body, pinTo: ['all'] }) }
  return (
    <section className="xs-sec" aria-label="New item" data-testid="ws-new-form">
      <div className="xs-bar">
        <input aria-label="Title" data-testid="ws-new-title" className="rc-select rc-grow" placeholder="Title" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
        <select aria-label="Kind" data-testid="ws-new-kind" className="rc-select" value={kind} onChange={(e) => setKind(e.target.value as ItemKind)}>{ITEM_KINDS.filter((k) => k !== 'tool' && k !== 'data').map((k) => <option key={k} value={k}>{k}</option>)}</select>
      </div>
      <textarea aria-label="Body (Markdown)" data-testid="ws-new-body" className="rc-select" rows={6} style={{ width: '100%' }} placeholder="Write in Markdown: # heading, - bullet, **bold**" value={body} onChange={(e) => setBody(e.target.value)} />
      <div className="xs-bar">
        <button type="button" className="cx-mode on" data-testid="ws-new-save" onClick={save}>Save</button>
        <button type="button" className="cx-mode" data-testid="ws-starter-paper" onClick={() => void send({ ...TODAY_PAPER, pinTo: ['all'] })}>📰 Start from the Today newspaper</button>
      </div>
      {error ? <p role="alert" className="u-muted" data-testid="ws-new-error">{error}</p> : null}
    </section>
  )
}
