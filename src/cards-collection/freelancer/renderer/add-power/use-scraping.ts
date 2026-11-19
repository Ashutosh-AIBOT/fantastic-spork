import { useCallback, useEffect, useState } from 'react'
import type { ScrapingSite, ScrapingView } from '../../../../shared/contracts/collections'

export interface ScrapingState {
  view: ScrapingView | null
  error: string | null
  busy: boolean
  /** Switch a group (`g:03`), a domain (`d:031`) or a website (`s:<id>`) on or off. */
  toggle: (key: string, on: boolean) => Promise<void>
}

/** The on/off picture of a card's websites. Nothing shows as changed until the app confirms it. */
export function useScraping(projectId: string, onSaved?: () => void): ScrapingState {
  const [view, setView] = useState<ScrapingView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    window.api.collections.scrapingView(projectId).then((r) => { if (r.ok) setView(r.value); else setError(r.error) }).catch((e) => setError(String(e)))
  }, [projectId])
  const toggle = useCallback(async (key: string, on: boolean) => {
    setBusy(true); setError(null)
    try {
      const r = await window.api.collections.scrapingToggle({ projectId, key, on })
      if (r.ok) { setView(r.value); onSaved?.() } else setError(r.error)
    } catch (e) { setError(e instanceof Error ? e.message : String(e)) } finally { setBusy(false) }
  }, [projectId, onSaved])
  return { view, error, busy, toggle }
}

/** The websites of one domain, with whether the card follows each. Loads again after every change. */
export function useSites(projectId: string, domain: number, version: unknown): { sites: ScrapingSite[] | null; error: string | null } {
  const [sites, setSites] = useState<ScrapingSite[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    window.api.collections.scrapingSites({ projectId, domain }).then((r) => { if (!live) return; if (r.ok) setSites(r.value); else setError(r.error) }).catch((e) => live && setError(String(e)))
    return () => { live = false }
  }, [projectId, domain, version])
  return { sites, error }
}
