import React, { useMemo, useState } from 'react'

/**
 * P18: the parts of a level dropdown (L1–L12), one look everywhere — the level's own card first (level chip, name,
 * type, "Open card ›"), a section heading with the count, rows with an icon tile and a one-line subtitle, a search box
 * once there are more than 8 children, and a quiet create button at the bottom.
 */
export function DropdownCardHeader({ level, icon, name, type, accent = '139, 92, 246', testId, selected = false, onOpen }: {
  level: string; icon: React.ReactNode; name: string; type: string; accent?: string; testId?: string
  /** This card is the one open now (a tick, like a chosen row). */
  selected?: boolean
  onOpen: () => void
}): React.JSX.Element {
  return (
    <button type="button" role="menuitem" aria-current={selected || undefined} data-testid={testId} className={`cosmic-dd-card${selected ? ' is-selected' : ''}`} style={{ ['--dd-accent' as string]: accent }} onClick={onOpen} title={`Open the ${name} card`}>
      <span className="cosmic-dd-chip">{level}</span>
      <span className="cosmic-dd-tile" aria-hidden>{icon}</span>
      <span className="cosmic-dd-card-text">
        <strong>{name}</strong>
        <small>{type}</small>
      </span>
      {selected ? <span className="cosmic-navbar-check">✓</span> : <span className="cosmic-dd-open">Open card ›</span>}
    </button>
  )
}

export function DropdownSection({ title, count }: { title: string; count?: number }): React.JSX.Element {
  return <div className="cosmic-navbar-dropdown-header cosmic-dd-section">{title}{typeof count === 'number' ? ` · ${count}` : ''}</div>
}

/** The inside of a row (put it in a DropdownItem): icon tile, name, one-line subtitle with the full text on hover. */
export function DropdownRowContent({ icon, name, subtitle, extra }: { icon: React.ReactNode; name: string; subtitle?: string; extra?: React.ReactNode }): React.JSX.Element {
  return (
    <span className="cosmic-dd-row" title={subtitle ? `${name} — ${subtitle}` : name}>
      <span className="cosmic-dd-tile" aria-hidden>{icon}</span>
      <span className="cosmic-dd-row-text">
        <span className="cosmic-dd-row-name">{name}{extra}</span>
        {subtitle ? <small className="cosmic-dd-row-sub">{subtitle}</small> : null}
      </span>
    </span>
  )
}

export const SEARCH_FROM = 9

/** Filters a long child list as you type; the box shows only from 9 children on. */
export function useDropdownFilter<T>(items: readonly T[], text: (t: T) => string): { query: string; setQuery: (q: string) => void; shown: readonly T[]; searchable: boolean } {
  const [query, setQuery] = useState('')
  const searchable = items.length >= SEARCH_FROM
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q && searchable ? items.filter((i) => text(i).toLowerCase().includes(q)) : items
  }, [items, query, searchable, text])
  return { query, setQuery, shown, searchable }
}

export function DropdownSearch({ query, setQuery, placeholder }: { query: string; setQuery: (q: string) => void; placeholder: string }): React.JSX.Element {
  return <input autoFocus className="cosmic-dd-search" aria-label={placeholder} placeholder={placeholder} value={query} onChange={(e) => setQuery(e.target.value)} />
}

/** The create action at the bottom: full width, quiet, after a hairline. */
export function DropdownCreate({ label, testId, onCreate }: { label: string; testId?: string; onCreate: () => void }): React.JSX.Element {
  return <button type="button" role="menuitem" data-testid={testId} className="cosmic-dd-create" onClick={onCreate}>＋ {label}</button>
}
