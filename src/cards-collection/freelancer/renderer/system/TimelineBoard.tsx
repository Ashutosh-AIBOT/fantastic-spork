import React, { useEffect, useMemo, useState } from 'react'
import type { ScraperItem } from '../../../../shared/contracts/ipc'

/** The entries of the websites that give a year (a researched life story: born, school, first job, awards), oldest first. */
export const timelineOf = (lists: readonly ScraperItem[][]): ScraperItem[] => {
  const seen = new Set<string>()
  return lists.flat().filter((i) => i.metric?.label === 'year' && !seen.has(i.title + i.metric.value) && seen.add(i.title + i.metric.value)).sort((a, b) => Number(a.metric!.value) - Number(b.metric!.value))
}

/** Every stored item of these websites (at most 24 websites), read again when `version` changes. */
function useAllItems(hosts: readonly string[], version: unknown): ScraperItem[][] {
  const key = useMemo(() => [...new Set(hosts)].slice(0, 24).join(','), [hosts])
  const [lists, setLists] = useState<ScraperItem[][]>([])
  useEffect(() => {
    if (!key) return undefined
    let live = true; const api = window.api.websiteScrapers
    void Promise.all(key.split(',').map((h) => api.items(h).then((r) => (r.ok ? r.value : [])))).then((l) => { if (live) setLists(l) })
    return () => { live = false }
  }, [key, version])
  return lists
}

/** A year-by-year board (from birth to now) for the cards whose websites give dated entries; nothing is shown for the others. */
export function TimelineBoard({ hosts, version, title = 'Year by year' }: { hosts: readonly string[]; version: unknown; title?: string }): React.JSX.Element | null {
  const lists = useAllItems(hosts, version); const items = useMemo(() => timelineOf(lists), [lists])
  if (items.length === 0) return null
  return (
    <section data-testid="timeline-board" style={{ padding: 14, borderRadius: 14, background: 'var(--surface-2)', marginBottom: 18 }} aria-label={title}>
      <h4 style={{ margin: '0 0 10px' }}>🕰️ {title} <small style={{ opacity: 0.6 }}>({items.length})</small></h4>
      <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6 }}>
        {items.map((i) => (
          <li key={i.title + i.metric!.value} data-testid="timeline-row" style={{ display: 'grid', gridTemplateColumns: '56px minmax(0,1fr) auto', gap: 10, alignItems: 'baseline' }}>
            <b style={{ color: 'var(--accent-text)' }}>{i.metric!.value}</b>
            <a href={i.url} target="_blank" rel="noreferrer noopener" title={i.snippet || i.title} style={{ minWidth: 0 }}>{i.title}</a>
            {i.tag ? <small style={{ opacity: 0.55 }}>{i.tag}</small> : null}
          </li>))}
      </ol>
    </section>
  )
}
