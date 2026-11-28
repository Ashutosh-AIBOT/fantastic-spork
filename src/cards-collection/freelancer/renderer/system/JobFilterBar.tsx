import React from 'react'
import { JOB_TRACKS, type JobTrackId } from '../../../../shared/system/job-tracks'

export interface JobFilterState {
  track: JobTrackId
  fresherJuniorOnly: boolean
  remoteOnly: boolean
  hasSalary: boolean
  sortBy: 'best' | 'newest'
  query: string
}

interface JobFilterBarProps {
  value: JobFilterState
  counts: Record<string, number>
  onChange: (next: JobFilterState) => void
}

/** Role-track, remote, salary, sort, and description search bar for scraped jobs. */
export function JobFilterBar({ value, counts, onChange }: JobFilterBarProps): React.JSX.Element {
  const set = (patch: Partial<JobFilterState>): void => onChange({ ...value, ...patch })
  return (
    <div className="job-filter-bar" data-testid="job-filter-bar" style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 8 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }} role="tablist" aria-label="Role tracks">
        {JOB_TRACKS.map((t) => {
          const active = value.track === t.id
          const n = counts[t.id] ?? 0
          return (
            <button
              key={t.id}
              type="button"
              data-testid={`track-${t.id}`}
              aria-pressed={active}
              onClick={() => set({ track: t.id })}
              style={{
                padding: '3px 8px', fontSize: 11, borderRadius: 999, cursor: 'pointer',
                border: active ? '1px solid var(--info)' : '1px solid var(--border-strong)',
                background: active ? 'color-mix(in srgb, var(--info) 18%, transparent)' : 'var(--surface-2)',
                color: active ? 'var(--info)' : 'inherit', fontWeight: active ? 600 : 400
              }}
            >
              {t.icon} {t.label} ({n})
            </button>
          )
        })}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', fontSize: 12 }}>
        <input
          type="search"
          data-testid="job-filter-query"
          placeholder="Search title, skills, or description…"
          value={value.query}
          onChange={(e) => set({ query: e.target.value })}
          style={{ flex: '1 1 200px', padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border-strong)', background: 'var(--surface-2)', color: 'inherit' }}
        />
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer', fontWeight: 600 }}>
          <input type="checkbox" data-testid="job-filter-fresher-junior" checked={value.fresherJuniorOnly} onChange={(e) => set({ fresherJuniorOnly: e.target.checked })} />
          🎓 Fresher &amp; Junior ({counts['fresher-junior'] ?? 0})
        </label>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
          <input type="checkbox" data-testid="job-filter-remote" checked={value.remoteOnly} onChange={(e) => set({ remoteOnly: e.target.checked })} />
          Remote only
        </label>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
          <input type="checkbox" data-testid="job-filter-salary" checked={value.hasSalary} onChange={(e) => set({ hasSalary: e.target.checked })} />
          Has salary
        </label>
        <select
          data-testid="job-filter-sort"
          aria-label="Sort jobs"
          value={value.sortBy}
          onChange={(e) => set({ sortBy: e.target.value as 'best' | 'newest' })}
          style={{ padding: '3px 6px', borderRadius: 6, border: '1px solid var(--border-strong)', background: 'var(--surface-2)', color: 'inherit' }}
        >
          <option value="best">Best match</option>
          <option value="newest">Newest</option>
        </select>
      </div>
    </div>
  )
}
