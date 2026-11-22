import React from 'react'
import { DEFAULT_FILTER, type Fresh, type JobFilter } from './filter-jobs'

/** The filter bar of the Jobs page: words, freshness, best score, remote, order. */
export function JobsFilters({ f, onChange }: { f: JobFilter; onChange: (f: JobFilter) => void }): React.JSX.Element {
  const set = (p: Partial<JobFilter>): void => onChange({ ...f, ...p })
  return (
    <div className="nk-filters" role="search">
      <input aria-label="Search jobs" placeholder="Search title, company, skill, city" value={f.q} onChange={(e) => set({ q: e.target.value })} />
      <select aria-label="Posted" value={f.fresh} onChange={(e) => set({ fresh: e.target.value as Fresh })}>
        <option value="any">Any time</option><option value="now">Just now</option><option value="hours">Within hours</option><option value="today">Today</option>
      </select>
      <select aria-label="Best fit" value={f.minScore} onChange={(e) => set({ minScore: Number(e.target.value) })}>
        <option value={0}>Any fit</option><option value={40}>Fit 40+</option><option value={60}>Fit 60+</option><option value={80}>Fit 80+</option>
      </select>
      <select aria-label="Order" value={f.sort} onChange={(e) => set({ sort: e.target.value as JobFilter['sort'] })}>
        <option value="newest">Newest first</option><option value="best">Best fit first</option>
      </select>
      <label className="nk-check"><input type="checkbox" checked={f.remote} onChange={(e) => set({ remote: e.target.checked })} /> Remote</label>
      <button type="button" onClick={() => onChange(DEFAULT_FILTER)}>Reset</button>
    </div>
  )
}
