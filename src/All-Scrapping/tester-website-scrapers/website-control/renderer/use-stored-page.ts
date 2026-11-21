import { useEffect, useState } from 'react'
import type { ScraperPage } from '../../../../shared/contracts/ipc'

export interface PageQuery { q: string; tag: string; day: string; page: number; pageSize: number }
export const FIRST: PageQuery = { q: '', tag: '', day: '', page: 1, pageSize: 25 }

/** One page of what is stored for these websites (the storage answers it: files today, a database later). Search words wait a moment so typing does not ask for every letter. */
export function useStoredPage(siteIds: readonly string[], version: unknown, query: PageQuery): { page: ScraperPage | null; loading: boolean; error: string | null } {
  const [page, setPage] = useState<ScraperPage | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null)
  const key = siteIds.join(',')
  useEffect(() => {
    if (!key) { setPage(null); setLoading(false); return undefined }
    let live = true; setLoading(true)
    const t = setTimeout(() => {
      void window.api.websiteScrapers.page({ siteIds: key.split(','), q: query.q || undefined, tag: query.tag || undefined, day: query.day || undefined, page: query.page, pageSize: query.pageSize }).then((r) => {
        if (!live) return
        if (r.ok) { setPage(r.value); setError(null) } else setError(r.error)
        setLoading(false)
      }).catch((e) => { if (live) { setError(String(e)); setLoading(false) } })
    }, query.q ? 250 : 0)
    return () => { live = false; clearTimeout(t) }
  }, [key, version, query.q, query.tag, query.day, query.page, query.pageSize])
  return { page, loading, error }
}
