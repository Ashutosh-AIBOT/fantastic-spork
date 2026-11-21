import { useCallback, useEffect, useState } from 'react'
import type { ScraperItem, ScraperRun, ScraperSiteDetail } from '../../../../shared/contracts/ipc'

export interface SiteState { detail: ScraperSiteDetail | null; runs: ScraperRun[]; items: ScraperItem[]; error: string | null; busy: boolean; missing: boolean }

/** One website's control data: its detail, run log and items; reloaded after every action and while it is being read. */
export function useSite(siteId: string) {
  const [s, setS] = useState<SiteState>({ detail: null, runs: [], items: [], error: null, busy: false, missing: false })
  const [n, setN] = useState(0)
  const api = window.api.websiteScrapers
  const reload = useCallback(() => setN((v) => v + 1), [])
  useEffect(() => {
    let live = true
    void Promise.all([api.site(siteId), api.runs(siteId), api.items(siteId)]).then(([d, r, i]) => {
      if (!live) return
      setS((p) => ({ ...p, detail: d.ok ? d.value : p.detail, missing: d.ok && d.value === null, runs: r.ok ? r.value : p.runs, items: i.ok ? i.value : p.items, error: d.ok ? null : d.error }))
    }).catch((e) => live && setS((p) => ({ ...p, error: String(e) })))
    return () => { live = false }
  }, [api, siteId, n])
  useEffect(() => { if (!s.detail?.running) return undefined; const t = setInterval(reload, 3000); return () => clearInterval(t) }, [s.detail?.running, reload])
  const act = useCallback(async (fn: () => Promise<{ ok: boolean; error?: string }>): Promise<void> => {
    setS((p) => ({ ...p, busy: true, error: null }))
    try { const r = await fn(); if (!r.ok) setS((p) => ({ ...p, error: r.error ?? 'Something went wrong.' })) } finally { setS((p) => ({ ...p, busy: false })); reload() }
  }, [reload])
  const sid = s.detail?.id ?? siteId // a row of a card is controlled as the website it belongs to
  return {
    ...s, reload,
    runNow: () => act(() => api.run(sid)),
    setOn: (on: boolean) => act(() => api.scopeToggle(`s:${sid}`, on)),
    setRule: (rule: { timesPerDay: number; windowStartHour: number; windowEndHour: number } | null) => act(() => api.setRule(`s:${sid}`, rule))
  }
}
