import { useEffect, useMemo, useState } from 'react'
import type { ScraperItem } from '../../../../shared/contracts/ipc'

/** What these websites found on one day (local), by website, read again when `version` changes; and the days that have anything. At most 24 websites; a website with nothing that day is left out. */
export function useCardItems(hosts: readonly string[], version: unknown, day: string): { items: Record<string, ScraperItem[]>; days: string[] } {
  const key = useMemo(() => [...new Set(hosts)].slice(0, 24).join(','), [hosts])
  const [items, setItems] = useState<Record<string, ScraperItem[]>>({}); const [days, setDays] = useState<string[]>([])
  useEffect(() => {
    if (!key) return undefined
    let live = true; const api = window.api.websiteScrapers; const ids = key.split(',')
    void api.day(ids, day).then((r) => { if (live && r.ok) setItems(r.value) })
    void api.days(ids).then((r) => { if (live && r.ok) setDays(r.value) })
    return () => { live = false }
  }, [key, version, day])
  return { items, days }
}
