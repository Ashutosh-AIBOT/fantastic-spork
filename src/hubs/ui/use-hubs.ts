import { useCallback, useEffect, useState } from 'react'
import type { GrantLevel, Hub } from '../index'
import type { HubCandidate, HubView, HubsResult } from '../../shared/contracts/hubs'
import type { TraceEvent } from '../../shared/trace'

export type HubTab = 'members' | 'agent' | 'tasks' | 'permissions' | 'activity'

/** All state of the hub screens. Every call goes through window.api.hubs, where the rules run. */
export function useHubs(companyId: string, open: boolean) {
  const [hubs, setHubs] = useState<Hub[] | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [view, setView] = useState<HubView | null>(null)
  const [candidates, setCandidates] = useState<HubCandidate[]>([])
  const [activity, setActivity] = useState<TraceEvent[]>([])
  const [tab, setTab] = useState<HubTab>('members')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const take = <T,>(r: HubsResult<T>): T | null => { if (r.ok) { setError(null); return r.value } setError(r.error); return null }

  const refresh = useCallback(async () => {
    if (!companyId) { setHubs([]); return }
    setHubs(take(await window.api.hubs.list(companyId)) ?? [])
  }, [companyId])

  const loadView = useCallback(async (id: string) => {
    const v = take(await window.api.hubs.view(id))
    setView(v)
    if (v) setCandidates(take(await window.api.hubs.candidates(v.hub.companyId, id)) ?? [])
    setActivity(take(await window.api.hubs.activity(id)) ?? [])
  }, [])

  useEffect(() => { if (open) void refresh() }, [open, refresh])
  useEffect(() => { if (selected) void loadView(selected); else setView(null) }, [selected, loadView])

  const act = async (fn: () => Promise<void>): Promise<void> => { setBusy(true); try { await fn() } finally { setBusy(false) } }

  return {
    hubs, selected, setSelected, creating, setCreating, view, candidates, activity, tab, setTab, error, busy, refresh,
    startCreate: () => { setSelected(null); setCreating(true); void (async () => setCandidates(take(await window.api.hubs.candidates(companyId)) ?? []))() },
    create: (name: string, cardIds: string[]) => act(async () => {
      const hub = take(await window.api.hubs.create({ companyId, name, cardIds }))
      if (hub) { setCreating(false); await refresh(); setSelected(hub.id) }
    }),
    addMember: (cardId: string) => act(async () => { if (selected) { const v = take(await window.api.hubs.addMember({ hubId: selected, cardId })); if (v) await loadView(selected) } }),
    removeMember: (cardId: string) => act(async () => { if (selected) { const v = take(await window.api.hubs.removeMember({ hubId: selected, cardId })); if (v) await loadView(selected) } }),
    setGrant: (cardId: string, level: GrantLevel | null) => act(async () => { if (selected) { const v = take(await window.api.hubs.setGrant({ hubId: selected, cardId, level })); if (v) await loadView(selected) } }),
    remove: () => act(async () => { if (selected && take(await window.api.hubs.delete(selected))) { setSelected(null); await refresh() } })
  }
}

export type HubsCtx = ReturnType<typeof useHubs>
