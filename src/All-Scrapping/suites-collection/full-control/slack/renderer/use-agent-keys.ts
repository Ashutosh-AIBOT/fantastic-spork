import { useCallback, useEffect, useState } from 'react'
import { keyOverview, type KeyOverview } from './key-view'

export interface AgentKeysState {
  overview: KeyOverview | null
  loading: boolean
  error: string | null
  saving: boolean
  setTabKey: (key: string | null) => Promise<boolean>
}

/** Loads the three key levels for one tab and saves or removes the tab key. Only masks are ever held. */
export function useAgentKeys(projectId: string, tabId: string): AgentKeysState {
  const [overview, setOverview] = useState<KeyOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setError(null)
    try {
      const [tabs, ai] = await Promise.all([window.api.collections.tabKeysList(projectId), window.api.dashboard.getAiSettings({ projectId })])
      if (!tabs.ok) { setError(tabs.error); return }
      const mine = tabs.value.find((t) => t.tabId === tabId)
      const card = ai.project && ai.project.hasKey && !ai.project.useGlobal ? ai.project.apiKeyMask : null
      setOverview(keyOverview({ tabMask: mine ? (mine.mask ?? '••••') : null, cardMask: card, globalMask: ai.global.hasKey ? ai.global.apiKeyMask : null }))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [projectId, tabId])

  useEffect(() => { setLoading(true); void load() }, [load])

  const setTabKey = useCallback(async (key: string | null): Promise<boolean> => {
    setSaving(true); setError(null)
    try {
      const r = await window.api.collections.tabKeySet({ projectId, tabId, key })
      if (!r.ok) { setError(r.error); return false }
      await load()
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      return false
    } finally {
      setSaving(false)
    }
  }, [projectId, tabId, load])

  return { overview, loading, error, saving, setTabKey }
}
