import React, { useCallback, useEffect, useState } from 'react'
import type { ProtectedItemView, TrashItemView } from '../../../../../shared/card-control'

const lastPart = (p: string): string => p.split(/[\\/]/).filter(Boolean).pop() ?? p
const when = (iso: string): string => (iso ? new Date(iso).toLocaleString() : '')

function useProtection(): { items: ProtectedItemView[]; trash: TrashItemView[]; err: string | null; setErr: (e: string | null) => void; reload: () => Promise<void> } {
  const [items, setItems] = useState<ProtectedItemView[]>([])
  const [trash, setTrash] = useState<TrashItemView[]>([])
  const [err, setErr] = useState<string | null>(null)
  const reload = useCallback(async (): Promise<void> => {
    const api = window.api?.collections
    if (typeof api?.protectionList !== 'function' || typeof api.trashList !== 'function') return
    const [p, t] = await Promise.all([api.protectionList(), api.trashList()])
    if (p.ok) setItems(p.value); else setErr(p.error)
    if (t.ok) setTrash(t.value); else setErr(t.error)
  }, [])
  useEffect(() => { void reload() }, [reload])
  return { items, trash, err, setErr, reload }
}

/** "Never delete this": what is protected from every cleanup, and the 7-day trash of what cleanups removed. */
export function ProtectedItemsPage(): React.JSX.Element {
  const { items, trash, err, setErr, reload } = useProtection()
  const [path, setPath] = useState('')
  const [reason, setReason] = useState('')
  const api = window.api?.collections

  const run = async <T,>(call: Promise<{ ok: true; value: T } | { ok: false; error: string }> | undefined): Promise<void> => {
    if (!call) return
    setErr(null)
    const res = await call
    if (!res.ok) setErr(res.error)
    await reload()
  }
  const add = async (): Promise<void> => {
    if (!path.trim()) return
    await run(api?.protectionAdd?.({ path: path.trim(), reason: reason.trim() }))
    setPath(''); setReason('')
  }
  const unprotect = async (item: ProtectedItemView): Promise<void> => {
    const typed = window.prompt(`Type "${lastPart(item.path)}" to let cleanups delete ${item.path} again.`)
    if (typed !== lastPart(item.path)) return
    await run(api?.protectionRemove?.(item.path))
  }
  const purge = async (entry: TrashItemView): Promise<void> => {
    if (window.prompt(`Type DELETE to remove ${entry.originalPath} for good. This cannot be undone.`) !== 'DELETE') return
    await run(api?.trashPurge?.([entry.id]))
  }

  const mine = items.filter((i) => i.source === 'user')
  const defaults = items.filter((i) => i.source === 'default')
  return (
    <div data-testid="protected-items-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 16 }}>
      <header className="page-header">
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3" /></svg>
        </span>
        <div style={{ flex: '1 1 0', minWidth: 0 }}>
          <h1 style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 28px)', fontWeight: 600 }}>Protected Items</h1>
          <p className="u-muted" style={{ margin: '2px 0 0', fontSize: 13 }}>Nothing here — nothing inside it, and no folder that contains it — can be deleted by any cleanup, by you or by an agent. Cleanups move other things to the trash below first.</p>
        </div>
      </header>
      {err ? <div role="alert" className="u-bad">{err}</div> : null}
      <section className="u-card">
        <strong>Protect something</strong>
        <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr) auto' }}>
          <input data-testid="protect-path" className="u-input" placeholder="/home/you/Desktop/important-folder" value={path} onChange={(e) => setPath(e.target.value)} />
          <input data-testid="protect-reason" className="u-input" placeholder="Why (e.g. client work)" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button type="button" data-testid="protect-add" className="u-primary" onClick={() => void add()}>🔒 Protect</button>
        </div>
      </section>
      <section className="u-card" data-testid="protected-mine">
        <strong>Protected by you ({mine.length})</strong>
        {mine.length === 0 ? <span className="u-muted">Nothing yet. Agents add here too when you tell them “never delete …”.</span> : null}
        {mine.map((i) => (
          <div key={i.path} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap', fontSize: 13 }}>
            <span style={{ overflowWrap: 'anywhere' }}><code>{i.path}</code> <span className="u-muted">· {i.reason} · {when(i.addedAt)}</span></span>
            <button type="button" className="u-ghost" data-testid={`unprotect-${lastPart(i.path)}`} onClick={() => void unprotect(i)}>Unprotect</button>
          </div>
        ))}
      </section>
      <section className="u-card" data-testid="protected-defaults">
        <strong>Always protected ({defaults.length})</strong>
        {defaults.map((i) => <div key={i.path} style={{ fontSize: 13, overflowWrap: 'anywhere' }}><code>{i.path}</code> <span className="u-muted">· {i.reason}</span></div>)}
      </section>
      <section className="u-card" data-testid="trash-list">
        <strong>Cosmic trash ({trash.length})</strong>
        <span className="u-muted" style={{ fontSize: 12.5 }}>Removed by a cleanup; restorable until the date shown, then emptied.</span>
        {trash.map((e) => (
          <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap', fontSize: 13 }}>
            <span style={{ overflowWrap: 'anywhere' }}><code>{e.originalPath}</code> <span className="u-muted">· {e.reason} · by {e.by} · until {when(e.purgeAfter)}</span></span>
            <span style={{ display: 'flex', gap: 6 }}>
              <button type="button" className="u-ghost" data-testid={`restore-${e.id}`} onClick={() => void run(api?.trashRestore?.(e.id))}>Restore</button>
              <button type="button" className="u-ghost u-bad" data-testid={`purge-${e.id}`} onClick={() => void purge(e)}>Delete for good</button>
            </span>
          </div>
        ))}
      </section>
    </div>
  )
}
