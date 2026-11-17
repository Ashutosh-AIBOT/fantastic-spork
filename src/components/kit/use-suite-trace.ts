import { useCallback, useEffect, useState } from 'react'
import type { TraceEvent } from '../../shared/trace'

const REFRESH_MS = 5000

export interface SuiteTrace { events: TraceEvent[]; loading: boolean; error: string | null }

/** The last 15 minutes of one suite's calls for one card, refreshed every few seconds while the page is open. */
export function useSuiteTrace(projectId: string | undefined, suiteId: string): SuiteTrace {
  const [state, setState] = useState<SuiteTrace>({ events: [], loading: true, error: null })
  const load = useCallback(async () => {
    if (!projectId) { setState({ events: [], loading: false, error: null }); return }
    try {
      const r = await window.api.collections.traceRead({ scope: 'card', projectId, suiteId })
      setState(r.ok ? { events: r.value, loading: false, error: null } : { events: [], loading: false, error: r.error })
    } catch (e) {
      setState({ events: [], loading: false, error: e instanceof Error ? e.message : String(e) })
    }
  }, [projectId, suiteId])
  useEffect(() => {
    void load()
    const timer = setInterval(() => void load(), REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])
  return state
}
