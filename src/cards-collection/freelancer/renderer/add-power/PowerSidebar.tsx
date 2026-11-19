import React from 'react'
import type { PowerRow } from '../../../../shared/contracts/collections'
import { POWER_SECTIONS } from './powers-view'

/** The sidebar: the three major sections (Suites collection, Domains scrapper, World leaders) with their entries and how many powers are on in each. */
export function PowerSidebar({ rows, group, onGroup }: { rows: readonly PowerRow[] | null; group: string; onGroup: (key: string) => void }): React.JSX.Element {
  const count = (key: string, ready: boolean): string => {
    if (!ready) return 'soon'
    const mine = (rows ?? []).filter((p) => p.group === key)
    return rows && mine.length > 0 ? `${mine.filter((p) => p.state !== 'not-added').length}/${mine.length}` : ''
  }
  return (
    <nav className="powers-groups" aria-label="Power sections">
      {POWER_SECTIONS.map((s) => (
        <div key={s.key} className="powers-section" data-testid={`section-${s.key}`}>
          <div className="powers-section-title"><span aria-hidden>{s.icon}</span> {s.title}</div>
          {s.entries.map((g) => (
            <button key={g.key} type="button" className={`powers-group${g.key === group ? ' is-active' : ''}`} aria-current={g.key === group} onClick={() => onGroup(g.key)}>
              <span aria-hidden>{g.icon}</span><span className="powers-group-title">{g.title}</span>
              <span className="powers-count">{count(g.key, g.ready)}</span>
            </button>
          ))}
        </div>
      ))}
    </nav>
  )
}
