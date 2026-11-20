import { useCallback, useEffect, useState } from 'react'
import type { CountryView } from '../../../../shared/contracts/collections'

/** One country's data from the app (the last daily read), with a refresh that reads it again now. */
export function useCountry(code: string | null): { data: CountryView | null; error: string | null; busy: boolean; refresh: () => Promise<void> } {
  const [data, setData] = useState<CountryView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let live = true; setData(null); setError(null)
    if (!code) return undefined
    window.api?.collections?.countryGet?.(code).then((r) => { if (!live) return; if (r.ok) setData(r.value); else setError(r.error) }).catch((e) => live && setError(String(e)))
    return () => { live = false }
  }, [code])
  const refresh = useCallback(async () => {
    if (!code) return
    setBusy(true); setError(null)
    try {
      const r = await window.api.collections.countryRefresh()
      if (!r.ok) { setError(r.error); return }
      const c = await window.api.collections.countryGet(code); if (c.ok) setData(c.value)
    } catch (e) { setError(e instanceof Error ? e.message : String(e)) } finally { setBusy(false) }
  }, [code])
  return { data, error, busy, refresh }
}
