import { useCallback, useEffect, useState } from 'react'
import { useDashboardStore } from '../../../../renderer/src/hooks/useDashboard'
import type { PowersView } from '../../../../shared/contracts/collections'

export interface PowersState {
  view: PowersView | null
  loading: boolean
  error: string | null
  /** The suite being saved right now, so its switch can show it. */
  saving: string | null
  reload: () => void
  toggle: (suiteId: string, enabled: boolean) => Promise<void>
}

/** Loads a card's powers and saves a switch. Nothing is shown as changed until the app confirms it. */
export function usePowers(projectId: string): PowersState {
  const [view, setView] = useState<PowersView | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState<string | null>(null)

  const reload = useCallback(() => {
    setLoading(true); setError(null)
    window.api.collections.powersList(projectId).then((r) => {
      if (r.ok) setView(r.value); else setError(r.error)
    }).catch((e) => setError(e instanceof Error ? e.message : String(e))).finally(() => setLoading(false))
  }, [projectId])

  useEffect(reload, [reload])

  const toggle = useCallback(async (suiteId: string, enabled: boolean) => {
    setSaving(suiteId); setError(null)
    try {
      const r = await window.api.collections.powersSet({ projectId, suiteId, enabled })
      if (r.ok) { setView(r.value); void useDashboardStore.getState().loadSnapshot() } else setError(r.error)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(null)
    }
  }, [projectId])

  return { view, loading, error, saving, reload, toggle }
}
