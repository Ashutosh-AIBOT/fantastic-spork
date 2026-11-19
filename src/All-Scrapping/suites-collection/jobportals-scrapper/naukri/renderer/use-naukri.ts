import { useCallback, useEffect, useRef, useState } from 'react'
import type { NaukriSettings, NaukriState } from '../../../../../shared/contracts/ipc/naukri-api'

/**
 * The Naukri suite's data for a screen. It refreshes at once when the service says something changed (a run starts, moves on, ends, settings saved),
 * and every 20 s as a fallback (so "next run in…" stays right). With `autoRun`, the first ever visit starts a first run by itself.
 */
export function useNaukri(opts: { autoRun?: boolean } = {}): { state: NaukriState | null; error: string | null; busy: boolean; runNow: () => Promise<void>; save: (p: Partial<NaukriSettings>) => Promise<void> } {
  const [state, setState] = useState<NaukriState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const tried = useRef(false)
  const refresh = useCallback(async () => {
    const r = await window.api?.naukri?.state()
    if (!r) setError('The Naukri service is not available.')
    else if (r.ok) { setState(r.value); setError(null) } else setError(r.error)
  }, [])
  const runNow = useCallback(async () => {
    const r = await window.api?.naukri?.run()
    if (r && !r.ok) setError(r.error)
    await refresh()
  }, [refresh])
  useEffect(() => {
    void refresh()
    const off = window.api?.naukri?.onChanged?.(() => void refresh())
    const t = setInterval(() => void refresh(), 20000)
    return () => { off?.(); clearInterval(t) }
  }, [refresh])
  useEffect(() => {
    if (opts.autoRun && state && !tried.current && state.runs.length === 0 && !state.running) { tried.current = true; void runNow() }
  }, [opts.autoRun, state, runNow])
  const save = useCallback(async (p: Partial<NaukriSettings>) => {
    const r = await window.api?.naukri?.saveSettings(p)
    if (r && !r.ok) setError(r.error)
    await refresh()
  }, [refresh])
  return { state, error, busy: Boolean(state?.running), runNow, save }
}
