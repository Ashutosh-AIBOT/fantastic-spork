import React, { useMemo, useState } from 'react'
import type { ScraperItem } from '../../../../shared/contracts/ipc/website-scrapers-api'
import { jobLevel, type JobLevel } from '../../../../shared/system/job-levels'
import { isFresherOrJunior, JOB_TRACKS, jobQualityScore, matchJobTracks, type JobTrackId } from '../../../../shared/system/job-tracks'
import { JobFilterBar, type JobFilterState } from './JobFilterBar'

const ageText = (iso: string | null | undefined, now: number): string => {
  if (!iso) return ''
  const mins = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000))
  if (mins < 60) return `${mins}m ago`
  if (mins < 1440) return `${Math.round(mins / 60)}h ago`
  return `${Math.round(mins / 1440)}d ago`
}

export const newestOf = (items: Record<string, ScraperItem[]>, limit = 15, level: JobLevel | null = null): Array<ScraperItem & { host: string }> =>
  Object.entries(items).filter(([h]) => /^(jb|ld)-/.test(h)).flatMap(([host, list]) => list.map((i) => ({ ...i, host }))).filter((i) => level === null || jobLevel(i.title, `${i.experience ?? ''} ${i.snippet ?? ''}`) === level).sort((a, b) => Date.parse(b.publishedAt ?? b.fetchedAt) - Date.parse(a.publishedAt ?? a.fetchedAt)).slice(0, limit)

const TRACK_LABEL = Object.fromEntries(JOB_TRACKS.map((t) => [t.id, `${t.icon} ${t.label}`])) as Record<JobTrackId, string>
const makeInitial = (level: JobLevel | null): JobFilterState => ({ track: 'all', fresherJuniorOnly: level === null, remoteOnly: false, hasSalary: false, sortBy: 'best', query: '' })

export function NewestBoard({ items, names, now = Date.now(), level = null }: { items: Record<string, ScraperItem[]>; names: Record<string, string>; now?: number; level?: JobLevel | null }): React.JSX.Element | null {
  const [filter, setFilter] = useState<JobFilterState>(() => makeInitial(level))
  const [openKey, setOpenKey] = useState<string | null>(null)
  const allRows = useMemo(() => Object.entries(items).filter(([h]) => /^(jb|ld)-/.test(h)).flatMap(([host, list]) => list.map((i) => ({ ...i, host, match: matchJobTracks(i) }))).filter((i) => level === null || jobLevel(i.title, `${i.experience ?? ''} ${i.snippet ?? ''}`) === level), [items, level])
  const hasJobs = useMemo(() => allRows.some((r) => r.host.startsWith('jb-')), [allRows])
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: allRows.length, 'target-roles': 0, 'fresher-junior': 0 }
    for (const r of allRows) {
      if (isFresherOrJunior(r)) c['fresher-junior'] += 1
      if (r.match.isTargetRole) c['target-roles'] += 1
      for (const t of r.match.tracks) c[t] = (c[t] ?? 0) + 1
    }
    return c
  }, [allRows])

  const visible = useMemo(() => {
    const q = filter.query.trim().toLowerCase()
    const filtered = allRows.filter((i) => {
      if (hasJobs && filter.fresherJuniorOnly && !isFresherOrJunior(i)) return false
      if (filter.track === 'target-roles' && !i.match.isTargetRole) return false
      if (filter.track !== 'all' && filter.track !== 'target-roles' && !i.match.tracks.includes(filter.track)) return false
      if (filter.remoteOnly && !i.remote && i.tag !== 'Remote' && !/remote/i.test(`${i.title} ${i.snippet ?? ''}`)) return false
      if (filter.hasSalary && !i.salaryText && !/[$€£₹]\s*\d/.test(i.snippet ?? '')) return false
      if (q && !`${i.title} ${i.company ?? ''} ${i.snippet ?? ''} ${(i.skills ?? []).join(' ')}`.toLowerCase().includes(q)) return false
      return true
    })
    return filtered.sort((a, b) => filter.sortBy === 'newest' ? Date.parse(b.publishedAt ?? b.fetchedAt) - Date.parse(a.publishedAt ?? a.fetchedAt) : jobQualityScore(b, { level, track: filter.track, now }) - jobQualityScore(a, { level, track: filter.track, now })).slice(0, 40)
  }, [allRows, filter, level, now])

  if (!allRows.length) return null
  return (
    <section className="powers-board" data-testid="newest-board">
      <h4>Newest &amp; Best Match ({visible.length}/{allRows.length})</h4>
      {hasJobs ? <JobFilterBar value={filter} counts={counts} onChange={setFilter} /> : null}
      <div className="newest-list">
        {visible.map((i, idx) => {
          const key = `${i.host}:${i.url}:${idx}`
          const expanded = openKey === key
          return (
            <div key={key} className="newest-row" data-testid="newest-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', flex: 1 }}>
                  <a href={i.applyUrl ?? i.url} target="_blank" rel="noreferrer">{i.title}</a>
                  {i.match.tracks.slice(0, 2).map((t) => <span key={t} className="powers-badge" style={{ fontSize: 10 }}>{TRACK_LABEL[t]}</span>)}
                  {i.experience ? <span className="powers-badge" style={{ fontSize: 10 }}>{i.experience}</span> : null}
                  {i.salaryText ? <span className="powers-badge" style={{ fontSize: 10 }}>{i.salaryText}</span> : null}
                </div>
                <span className="powers-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <span>{i.company ? `${i.company} · ` : ''}{names[i.host] ?? i.host} · {ageText(i.publishedAt ?? i.fetchedAt, now)}</span>
                  {i.snippet || i.skills?.length ? <button type="button" onClick={() => setOpenKey(expanded ? null : key)} style={{ fontSize: 10, padding: '1px 6px', cursor: 'pointer' }}>{expanded ? 'Hide' : 'Details'}</button> : null}
                </span>
              </div>
              {expanded ? (
                <div className="powers-muted" style={{ fontSize: 11, paddingLeft: 4 }}>
                  {i.snippet ? <p style={{ margin: '2px 0' }}>{i.snippet}</p> : null}
                  {i.skills?.length ? <p style={{ margin: '2px 0' }}>Skills: {i.skills.join(', ')}</p> : null}
                  <a href={i.applyUrl ?? i.url} target="_blank" rel="noreferrer">Apply directly ↗</a>
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    </section>
  )
}
