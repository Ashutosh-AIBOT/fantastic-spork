import React, { useState } from 'react'
import type { Notebook } from '../shared/types'
import { useStudio } from './store'

const copy = (t: string): void => { void navigator.clipboard?.writeText(t) }
const KIND = { url: 'Website', youtube: 'YouTube', text: 'Text', drive: 'Google Drive', file: 'File' } as const

/** The source pack of a notebook: paste links or text (one per line), see what is added in NotebookLM and what is still to add; copy all the links in one go. */
export function SourcesTab({ nb }: { nb: Notebook }): React.JSX.Element {
  const { addSources, updateSource, removeSource } = useStudio(); const [text, setText] = useState(''); const [note, setNote] = useState(''); const [msg, setMsg] = useState('')
  const links = nb.sources.filter((s) => s.kind === 'url' || s.kind === 'youtube' || s.kind === 'drive'); const todo = nb.sources.filter((s) => !s.added)
  return (
    <>
      <section className="nl-box" aria-label="Add sources">
        <h3>Add sources</h3><p className="nl-sub">Paste website, YouTube or Google Drive links, one on each line. Anything else is kept as a text source. NotebookLM takes the links in one paste (Add source → Websites).</p>
        <textarea aria-label="Sources to add" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder={'https://example.com/article\nhttps://www.youtube.com/watch?v=…'} />
        <div className="nl-row" style={{ marginTop: 8 }}><input aria-label="Note for these sources" style={{ flex: 1, minWidth: 180 }} placeholder="Note (optional): why these sources" value={note} onChange={(e) => setNote(e.target.value)} />
          <button type="button" className="nl-btn primary" disabled={!text.trim()} onClick={() => { const n = addSources(nb.id, text, note.trim()); setMsg(n ? `${n} source${n === 1 ? '' : 's'} added` : 'Already in the pack'); setText('') }}>Add to pack</button>{msg ? <span className="nl-empty" role="status">{msg}</span> : null}</div>
      </section>
      <section className="nl-box" aria-label="Source pack">
        <div className="nl-row" style={{ justifyContent: 'space-between' }}><div><h3>Source pack ({nb.sources.length})</h3><p className="nl-sub" style={{ margin: 0 }}>{todo.length} still to add in NotebookLM</p></div>
          <div className="nl-row"><button type="button" className="nl-btn" disabled={!links.length} onClick={() => copy(links.map((s) => s.value).join('\n'))}>Copy all links ({links.length})</button><button type="button" className="nl-btn" disabled={!todo.length} onClick={() => todo.forEach((s) => updateSource(nb.id, s.id, { added: true }))}>Mark all added</button></div></div>
        {nb.sources.length === 0 ? <p className="nl-empty" style={{ marginTop: 10 }}>No sources yet. Add the pages, videos and notes this notebook should be built from.</p> : (
          <ul className="nl-list" style={{ marginTop: 10 }}>{nb.sources.map((s) => (
            <li key={s.id} className="nl-item" data-testid="source-row"><div className="nl-row"><span className="nl-chip">{KIND[s.kind]}</span><span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{s.value}</span></div>
              {s.note ? <small className="nl-empty">{s.note}</small> : null}
              <div className="nl-row"><label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" style={{ width: 'auto' }} checked={s.added} onChange={(e) => updateSource(nb.id, s.id, { added: e.target.checked })} />Added in NotebookLM</label><button type="button" className="nl-btn" onClick={() => copy(s.value)}>Copy</button><button type="button" className="nl-btn" onClick={() => removeSource(nb.id, s.id)}>Remove</button></div></li>))}</ul>)}
      </section>
    </>
  )
}
