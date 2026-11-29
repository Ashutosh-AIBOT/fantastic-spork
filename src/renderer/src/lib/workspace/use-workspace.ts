import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { shownOn, type WorkItemMeta } from '../../../../shared/workspace'
import { useCurrentCard } from '../activity/use-card-activity'

interface Ui { items: WorkItemMeta[]; load: () => Promise<void> }
/** The workspace items (without bodies), shared by the sidebar rows and the pages; reloaded after every change. */
export const useWorkspaceStore = create<Ui>((set) => ({
  items: [],
  load: async () => { try { const r = await window.api?.collections?.workspaceList?.(); if (r?.ok) set({ items: r.value }) } catch { /* the rows stay as they were */ } }
}))

export interface WorkRow { id: string; title: string; icon: string }
/** The rows the Xomni Workspace dropdown of the card on screen shows: the items pinned to every card or to this one. Refreshed every 30 s. */
export function useWorkspaceRows(): WorkRow[] {
  const cardId = useCurrentCard((s) => s.ctx.cardId)
  const items = useWorkspaceStore((s) => s.items)
  const [, tick] = useState(0)
  useEffect(() => {
    void useWorkspaceStore.getState().load()
    const t = setInterval(() => { void useWorkspaceStore.getState().load(); tick((n) => n + 1) }, 30_000)
    return () => clearInterval(t)
  }, [])
  return items.filter((i) => shownOn(i, cardId)).map((i) => ({ id: `card-ws:${i.id}`, title: i.title, icon: i.icon }))
}
