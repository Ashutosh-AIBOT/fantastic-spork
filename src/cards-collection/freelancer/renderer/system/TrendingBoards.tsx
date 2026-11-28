import React from 'react'
import type { ScraperItem } from '../../../../shared/contracts/ipc'

const box: React.CSSProperties = { flex: '1 1 300px', minWidth: 0, padding: 14, borderRadius: 14, background: 'var(--surface-2)' }
const day = (i: ScraperItem): string => (i.publishedAt ?? i.fetchedAt).slice(0, 10)
const COUNTRY: Record<string, string> = { US: 'the US', IN: 'India', EN: 'English' }

interface Board { key: string; title: string; rows: ScraperItem[] }
/** One board for each ranking a website gives (by its group, like a country): the newest day's list in the website's own order. */
export function rankedBoards(items: Record<string, ScraperItem[]>, names: Record<string, string>): Board[] {
  const out: Board[] = []
  for (const [host, list] of Object.entries(items)) {
    for (const tag of [...new Set(list.filter((i) => i.rank).map((i) => i.tag ?? ''))]) {
      const mine = list.filter((i) => i.rank && (i.tag ?? '') === tag); const newest = mine.map(day).sort().pop()
      out.push({ key: `${host}-${tag}`, title: `${names[host] ?? host}${tag ? ` · ${COUNTRY[tag] ?? tag}` : ''}`, rows: mine.filter((i) => day(i) === newest).sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0)).slice(0, 10) })
    }
  }
  return out
}
/** The newest of everything that has no ranking (articles, posts), with the website each came from. */
export function latestRows(items: Record<string, ScraperItem[]>, limit = 12): Array<ScraperItem & { host: string }> {
  return Object.entries(items).flatMap(([host, list]) => list.filter((i) => !i.rank && i.metric?.label !== 'year').slice(0, 6).map((i) => ({ ...i, host }))).sort((a, b) => (b.publishedAt ?? b.fetchedAt).localeCompare(a.publishedAt ?? a.fetchedAt)).slice(0, limit)
}

/** What is on top right now (the rankings the websites give, with their numbers) and the newest articles: the data this card exists for. */
export function TrendingBoards({ items, names }: { items: Record<string, ScraperItem[]>; names: Record<string, string> }): React.JSX.Element | null {
  const boards = rankedBoards(items, names); const latest = latestRows(items)
  if (boards.length === 0 && latest.length === 0) return null
  return (
    <div data-testid="trending-boards" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
      {boards.map((b) => (
        <section key={b.key} style={box} data-testid={`board-${b.key}`} aria-label={b.title}>
          <h4 style={{ margin: '0 0 8px' }}>🔥 {b.title}</h4>
          <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 5 }}>
            {b.rows.map((i) => (
              <li key={i.url + i.title} data-testid="board-row" style={{ display: 'flex', gap: 8, alignItems: 'baseline', justifyContent: 'space-between' }}>
                <span style={{ minWidth: 0 }}><b style={{ opacity: 0.55, marginRight: 6 }}>{i.rank}</b><a href={i.url} target="_blank" rel="noreferrer noopener">{i.title}</a></span>
                {i.metric ? <small style={{ whiteSpace: 'nowrap', color: 'var(--accent-text)' }}>{i.metric.value} {i.metric.label}</small> : null}
              </li>))}
          </ol>
        </section>))}
      {latest.length > 0 ? (
        <section style={{ ...box, flex: '2 1 360px' }} data-testid="board-latest" aria-label="Newest articles">
          <h4 style={{ margin: '0 0 8px' }}>📰 Newest from the websites</h4>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 5 }}>
            {latest.map((i) => <li key={i.url} data-testid="latest-row"><a href={i.url} target="_blank" rel="noreferrer noopener"><b>{i.title}</b></a> <small style={{ opacity: 0.6 }}>{names[i.host] ?? i.host} · {day(i)}</small></li>)}
          </ul>
        </section>) : null}
    </div>
  )
}
