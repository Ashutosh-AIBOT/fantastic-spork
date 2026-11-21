import React, { useCallback, useEffect, useState } from 'react'
import type { ScopeApi } from '../add-power/scope-api'

/** Whether the app reads this card's websites in the background (Global Settings → Domain scrapers has the same switch): one button for all of them. */
export function ReadControl({ api, domain, refreshKey }: { api: ScopeApi; domain: number; refreshKey: unknown }): React.JSX.Element {
  const [ids, setIds] = useState<string[]>([])
  const [state, setState] = useState<{ on: number; total: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => {
    api.sites(domain).then(async (r) => {
      if (!r.ok) return
      const all = r.value.filter((s) => s.status !== 'blocked' && s.status !== 'tool').map((s) => s.id); setIds(all) // a blocked website or a tool with no public data is never switched on
      const s = await window.api.websiteScrapers.scopeStatus(all); if (s.ok) setState(s.value)
    }).catch(() => undefined)
  }, [api, domain])
  useEffect(load, [load, refreshKey])
  const allOn = state !== null && state.total > 0 && state.on === state.total
  const press = async (): Promise<void> => { setBusy(true); try { await window.api.websiteScrapers.toggleMany(ids, !allOn); load() } finally { setBusy(false) } }
  return (
    <div className="powers-root" data-testid="read-control">
      <span aria-hidden>📡</span><b>{state ? `${state.on} of ${state.total} websites are read by the app` : 'Checking…'}</b>
      <button type="button" disabled={busy || !state} onClick={() => void press()}>{allOn ? 'Stop reading these' : 'Read these websites'}</button>
    </div>
  )
}
