import { useEffect, useMemo, useState } from 'react'
import type { ScraperItem } from '../../../../shared/contracts/ipc'

/** The stored items of some websites (newest first), read again when `version` changes. At most 24 websites; a website that has none is left out. */
export function useCardItems(hosts: readonly string[], version: unknown): Record<string, ScraperItem[]> {
  const key = useMemo(() => [...new Set(hosts)].slice(0, 24).join(','), [hosts])
  const [items, setItems] = useState<Record<string, ScraperItem[]>>({})
  useEffect(() => {
    if (!key) return undefined
    let live = true
    void Promise.all(key.split(',').map(async (h) => { const r = await window.api.websiteScrapers.items(h); return [h, r.ok ? r.value : []] as const })).then((all) => { if (live) setItems(Object.fromEntries(all.filter(([, v]) => v.length > 0))) })
    return () => { live = false }
  }, [key, version])
  return items
}
