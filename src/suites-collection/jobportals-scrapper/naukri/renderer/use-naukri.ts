import { useCallback, useEffect, useState } from 'react'
import type { NaukriSettings, NaukriState } from '../../../../shared/contracts/ipc/naukri-api'

/** The Naukri suite's data for a screen: loads the state, refreshes while it is open, and runs actions. */
export function useNaukri(pollMs = 15000): { state: NaukriState | null; error: string | null; busy: boolean; refresh: () => Promise<void>; runNow: () => Promise<void>; save: (p: Partial<NaukriSettings>) => Promise<void> } {
  const [state, setState] = useState<NaukriState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const refresh = useCallback(async () => {
    const r = await window.api?.naukri?.state()
    if (!r) setError('The Naukri service is not available.')
    else if (r.ok) { setState(r.value); setError(null) } else setError(r.error)
  }, [])
  useEffect(() => { void refresh(); const t = setInterval(() => void refresh(), pollMs); return () => clearInterval(t) }, [refresh, pollMs])
  const runNow = useCallback(async () => {
    setBusy(true)
    try { const r = await window.api?.naukri?.run(); if (r && !r.ok) setError(r.error) } finally { setBusy(false); await refresh() }
  }, [refresh])
  const save = useCallback(async (p: Partial<NaukriSettings>) => {
    const r = await window.api?.naukri?.saveSettings(p)
    if (r && !r.ok) setError(r.error)
    await refresh()
  }, [refresh])
  return { state, error, busy: busy || Boolean(state?.running), refresh, runNow, save }
}
