import { useCallback, useEffect, useState } from 'react'
import type { ScrapingSite, ScrapingView } from '../../../../shared/contracts/collections'
import { refreshCardWebsites } from '../../../../renderer/src/lib/card-websites'
import type { ScopeApi } from './scope-api'

export interface ScrapingState {
  api: ScopeApi
  view: ScrapingView | null
  error: string | null
  busy: boolean
  /** Switch a group (`g:03`), a domain (`d:031`) or a website (`s:<id>`) on or off. */
  toggle: (key: string, on: boolean) => Promise<void>
  /** Load the picture again (after something else changed it). */
  reload: () => void
}

/** The on/off picture of a card's websites. Nothing shows as changed until the app confirms it. */
export function useScraping(api: ScopeApi, onSaved?: () => void): ScrapingState {
  const [view, setView] = useState<ScrapingView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [n, setN] = useState(0)
  const reload = useCallback(() => setN((v) => v + 1), [])
  useEffect(() => {
    api.view().then((r) => { if (r.ok) setView(r.value); else setError(r.error) }).catch((e) => setError(String(e)))
  }, [api, n])
  const toggle = useCallback(async (key: string, on: boolean) => {
    setBusy(true); setError(null)
    try {
      const r = await api.toggle(key, on)
      if (r.ok) { setView(r.value); onSaved?.(); if (r.value.projectId?.startsWith('sys-')) void refreshCardWebsites(r.value.projectId) } else setError(r.error)
    } catch (e) { setError(e instanceof Error ? e.message : String(e)) } finally { setBusy(false) }
  }, [api, onSaved])
  return { api, view, error, busy, toggle, reload }
}

/** The websites of one domain, with whether the card follows each. Loads again after every change. */
export function useSites(api: ScopeApi, domain: number, version: unknown): { sites: ScrapingSite[] | null; error: string | null } {
  const [sites, setSites] = useState<ScrapingSite[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    api.sites(domain).then((r) => { if (!live) return; if (r.ok) setSites(r.value); else setError(r.error) }).catch((e) => live && setError(String(e)))
    return () => { live = false }
  }, [api, domain, version])
  return { sites, error }
}
