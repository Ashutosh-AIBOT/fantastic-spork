import React from 'react'
import type { ScraperItem } from '../../../../shared/contracts/ipc'
import { jobLevel, JOB_LEVELS, type JobLevel } from '../../../../shared/system/job-levels'

const when = (iso: string | null, now: number): string => {
  const t = iso ? Date.parse(iso) : NaN; if (Number.isNaN(t)) return ''
  const m = Math.max(0, Math.round((now - t) / 60000)); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`
}
/** The newest postings of the Jobs or Leads Scrapper across the card's websites, by their own posting time (not the time they were read). */
export const newestOf = (items: Record<string, ScraperItem[]>, limit = 15, level: JobLevel | null = null): Array<ScraperItem & { host: string }> =>
  Object.entries(items).filter(([h]) => /^(jb|ld)-/.test(h)).flatMap(([host, list]) => list.map((i) => ({ ...i, host }))).filter((i) => level === null || jobLevel(i.title) === level).sort((a, b) => Date.parse(b.publishedAt ?? b.fetchedAt) - Date.parse(a.publishedAt ?? a.fetchedAt)).slice(0, limit)

/** "Newest jobs" (or leads): who, where, how long ago, and the link to apply or open. Nothing is shown for other cards. */
export function NewestBoard({ items, names, now = Date.now(), level = null }: { items: Record<string, ScraperItem[]>; names: Record<string, string>; now?: number; level?: JobLevel | null }): React.JSX.Element | null {
  const rows = newestOf(items, 15, level); if (rows.length === 0) return null
  const jobs = rows.some((r) => r.company !== undefined)
  return (
    <section data-testid="newest-board" aria-label={jobs ? 'Newest jobs' : 'Newest leads'} style={{ padding: 14, borderRadius: 14, background: 'rgba(255,255,255,0.04)', marginBottom: 18 }}>
      <h4 style={{ margin: '0 0 10px' }}>{jobs ? '⚡ Newest jobs' : '⚡ Newest leads'} <small style={{ opacity: 0.6 }}>(newest first{level ? `, level ${level}: ${JOB_LEVELS[level - 1].name}` : ''})</small></h4>
      <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6 }}>
        {rows.map((r) => (
          <li key={r.host + r.url} data-testid="newest-row" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: 12, alignItems: 'baseline' }}>
            <div style={{ minWidth: 0 }}>
              <a href={r.url} target="_blank" rel="noreferrer noopener" title={r.title} style={{ fontWeight: 600, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.title}</a>
              <small style={{ opacity: 0.65 }}>{[r.company, r.location, r.tag, names[r.host]].filter(Boolean).join(' · ')}{r.metric ? ` · ${r.metric.value} ${r.metric.label}` : ''}</small>
            </div>
            <small style={{ opacity: 0.6, whiteSpace: 'nowrap' }}>{when(r.publishedAt, now)}</small>
          </li>))}
      </ul>
    </section>
  )
}
