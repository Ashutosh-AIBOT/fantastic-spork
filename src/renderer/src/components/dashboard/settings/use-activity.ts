import { useCallback, useEffect, useState } from 'react'
import type { TraceEvent } from '../../../../../shared/trace'

export interface ActivityState {
  events: TraceEvent[]
  loading: boolean
  error: string | null
  reload: () => void
}

const REFRESH_MS = 5000

/** The last 15 minutes of a card's trace, refreshed every few seconds while the page is open. */
export function useActivity(projectId: string): ActivityState {
  const [events, setEvents] = useState<TraceEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const r = await window.api.collections.traceRead({ scope: 'card', projectId })
      if (r.ok) { setEvents(r.value); setError(null) } else setError(r.error)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    setLoading(true); void load()
    const timer = setInterval(() => void load(), REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])

  return { events, loading, error, reload: () => { setLoading(true); void load() } }
}
