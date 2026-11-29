import React, { useEffect, useState } from 'react'
import { PageHeader } from '../../common/PageHeader'
import { LayersIcon } from '../../common/ShellIcons'
import { useCurrentCard } from '../../../lib/activity/use-card-activity'
import { useBindingData } from './use-bindings'
import { useWorkspaceStore } from '../../../lib/workspace/use-workspace'
import { shownOn, type WorkItem } from '../../../../../shared/workspace'
import { WorkspaceFrame } from './WorkspaceFrame'
import { WorkspaceNewForm } from './WorkspaceNewForm'

/** Xomni Workspace → one item, in its sandboxed frame, reading live app values. */
export function WorkspaceItemPage({ id }: { id: string }): React.JSX.Element {
  const data = useBindingData()
  const [item, setItem] = useState<WorkItem | null>(null); const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    void window.api?.collections?.workspaceGet?.(id).then((r) => { if (!live) return; if (r?.ok) { setItem(r.value); setError(null) } else if (r) setError(r.error) }).catch(() => undefined)
    return () => { live = false }
  }, [id])
  return (
    <div data-testid="workspace-item" className="u-text xs-page ws-page">
      <PageHeader icon={<span aria-hidden>{item?.icon ?? '🧪'}</span>} title={item?.title ?? 'Workspace item'} subtitle={item ? `${item.kind} · made by ${item.createdBy}` : undefined} />
      {error ? <p role="alert" className="u-muted" data-testid="ws-missing">{error} It may have been deleted.</p> : item ? <WorkspaceFrame item={item} data={data} /> : null}
    </div>
  )
}

/** Xomni Workspace → all items: open, choose where each shows in the sidebar, delete (your own click, with a check first). */
export function WorkspaceHomePage(): React.JSX.Element {
  const cardId = useCurrentCard((s) => s.ctx.cardId)
  const { items, load } = useWorkspaceStore()
  const [opened, setOpened] = useState<string | null>(null); const [making, setMaking] = useState(false)
  const [confirm, setConfirm] = useState<string | null>(null); const [error, setError] = useState<string | null>(null)
  useEffect(() => { void load() }, [load])
  const pin = async (id: string, to: 'all' | 'card' | 'none'): Promise<void> => {
    const it = items.find((i) => i.id === id); if (!it) return
    const others = it.pinTo.filter((x) => x !== 'all' && x !== cardId)
    const r = await window.api?.collections?.workspaceSave?.({ id, pinTo: to === 'all' ? ['all'] : to === 'card' ? [...others, cardId] : others })
    if (r && !r.ok) setError(r.error); await load()
  }
  const remove = async (id: string): Promise<void> => { const r = await window.api?.collections?.workspaceDelete?.(id); if (r && !r.ok) setError(r.error); setConfirm(null); await load() }
  if (opened) return <div><button type="button" className="cx-mode ws-back" data-testid="ws-back" onClick={() => setOpened(null)}>← All items</button><WorkspaceItemPage id={opened} /></div>
  return (
    <div data-testid="workspace-home" className="u-text xs-page">
      <PageHeader icon={<LayersIcon size={20} />} title="Xomni Workspace" subtitle="Notes, reports, newspapers and tools your agents made. They can read real app values; they cannot reach the network or your files." />
      <div className="xs-bar"><button type="button" className="cx-mode" data-testid="ws-new" aria-pressed={making} onClick={() => setMaking(!making)}>＋ New item</button></div>
      {making ? <WorkspaceNewForm onSaved={() => { setMaking(false); void load() }} /> : null}
      {error ? <p role="alert" className="u-muted">{error}</p> : null}
      {items.length === 0 ? <p className="u-muted" data-testid="ws-empty">Nothing here yet. Ask Xomni, Hermes, OpenClaw or Claude Code (connected over MCP) to make something: a newspaper from today's scrapes, a goal board, a checklist. Each item gets its own row in the sidebar.</p> : null}
      <ul className="rc-list">
        {items.map((i) => {
          const where = i.pinTo.includes('all') ? 'all' : shownOn(i, cardId) ? 'card' : 'none'
          return (
            <li key={i.id} className="rc-ws" data-testid={`ws-item-${i.id}`}>
              <span aria-hidden>{i.icon}</span>
              <span className="rc-main"><b>{i.title}</b><small className="u-muted">{i.kind} · made by {i.createdBy} · {new Date(i.updatedAt).toLocaleDateString()} · {Math.max(1, Math.round(i.bytes / 1024))} KB</small></span>
              <select aria-label={`Sidebar row of ${i.title}`} className="rc-select" value={where} onChange={(e) => void pin(i.id, e.target.value as 'all' | 'card' | 'none')}>
                <option value="all">In every card</option><option value="card">Only this card</option><option value="none">Not in the sidebar</option>
              </select>
              <button type="button" className="cx-mode" onClick={() => setOpened(i.id)} data-testid={`ws-open-${i.id}`}>Open</button>
              {confirm === i.id
                ? <><button type="button" className="cx-mode on" data-testid={`ws-confirm-${i.id}`} onClick={() => void remove(i.id)}>Delete for good</button><button type="button" className="cx-mode" onClick={() => setConfirm(null)}>Keep</button></>
                : <button type="button" className="cx-mode" data-testid={`ws-delete-${i.id}`} onClick={() => setConfirm(i.id)}>Delete</button>}
            </li>)
        })}
      </ul>
    </div>
  )
}
