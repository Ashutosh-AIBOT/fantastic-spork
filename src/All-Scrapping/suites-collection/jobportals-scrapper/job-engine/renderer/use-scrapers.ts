import { useCallback, useEffect, useState } from 'react'
import type { ScraperItem, ScraperResult, ScraperRun, ScraperSiteRow } from '../../../../../shared/contracts/ipc'

const api = (): Window['api']['websiteScrapers'] => window.api.websiteScrapers
const unwrap = <T,>(r: ScraperResult<T>): T => { if (!r.ok) throw new Error(r.error); return r.value }

/** Sites, the run log and the latest items of the open site. Read-only apart from "run now" and on/off. */
export function useScrapers() {
  const [rows, setRows] = useState<ScraperSiteRow[]>([])
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [runs, setRuns] = useState<ScraperRun[]>([])
  const [items, setItems] = useState<ScraperItem[]>([])
  const [busy, setBusy] = useState<Set<string>>(new Set())

  const reload = useCallback(async (): Promise<void> => {
    try {
      setRows(unwrap(await api().list())); setError(null)
      if (open) { setRuns(unwrap(await api().runs(open))); setItems(unwrap(await api().items(open))) }
    } catch (e) { setError(e instanceof Error ? e.message : String(e)) }
  }, [open])

  useEffect(() => { void reload(); const t = setInterval(() => void reload(), 4000); return () => clearInterval(t) }, [reload])

  const mark = (id: string, on: boolean): void => setBusy((b) => { const n = new Set(b); if (on) n.add(id); else n.delete(id); return n })
  const run = async (id: string): Promise<void> => {
    mark(id, true)
    try { unwrap(await api().run(id)) } catch (e) { setError(e instanceof Error ? e.message : String(e)) } finally { mark(id, false); await reload() }
  }
  const runAll = async (): Promise<void> => { await Promise.all(rows.filter((r) => r.enabled).map((r) => run(r.id))) }
  const toggle = async (id: string, on: boolean): Promise<void> => { try { unwrap(await api().setEnabled(id, on)) } catch (e) { setError(String(e)) } await reload() }
  return { rows, error, open, setOpen, runs, items, busy, run, runAll, toggle }
}
