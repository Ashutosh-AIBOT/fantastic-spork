import React, { useState } from 'react'
import { CARD_TYPES } from '../../../../shared/card-types'
import { orderTypes, usePinnedTypes } from '../../lib/cards/pinned-types'
import { PAGE_KEY } from './smart-pages'

const USER_CARD_TYPES = CARD_TYPES.filter((t) => !t.system)
type CardTypeRow = (typeof USER_CARD_TYPES)[number]

/**
 * P17 Individual profile cards: pinned types first (drag to reorder), then the ones in use, then "More" (unused types,
 * hidden but never removed). 📌 pins or unpins a type for this Profile Home.
 */
export function WaysTypeRows({ projectId, selected, active, counts, onSelect }: {
  projectId: string; selected: boolean; active: string | null | undefined; counts: Map<string, number>; onSelect: (projectId: string, tab: string) => void
}): React.JSX.Element {
  const { pinned, togglePin, move } = usePinnedTypes(projectId)
  const [moreOpen, setMoreOpen] = useState(false)
  const [dragging, setDragging] = useState<string | null>(null)
  const groups = orderTypes(USER_CARD_TYPES, pinned, (id) => (counts.get(id) ?? 0) > 0)

  const row = (t: CardTypeRow, isPinned: boolean): React.JSX.Element => {
    const typeKey = `${PAGE_KEY}cardtype:${t.id}`
    const count = counts.get(t.id) ?? 0
    const [icon, ...rest] = t.label.split(' ')
    return (
      <div key={t.id} className="side-row-wrap"
        draggable={isPinned} onDragStart={() => setDragging(t.id)} onDragEnd={() => setDragging(null)}
        onDragOver={(e) => { if (isPinned && dragging) e.preventDefault() }} onDrop={() => { if (dragging) move(dragging, t.id); setDragging(null) }}>
        <button type="button" data-testid={`smart-cardtype-${t.id}`} aria-current={selected && active === typeKey ? 'page' : undefined} className={`basic-project-tab-btn side-row side-row-flex${selected && active === typeKey ? ' is-active' : ''}`} onClick={() => onSelect(projectId, typeKey)} title={t.description}>
          <span className="side-item-icon" aria-hidden>{icon}</span>
          <span className="side-item-label">{rest.join(' ') || t.label}</span>
          {count > 0 ? <span className="side-count-pill">{count}</span> : null}
        </button>
        <button type="button" data-testid={`smart-pin-${t.id}`} aria-label={isPinned ? `Unpin ${t.label}` : `Pin ${t.label}`} aria-pressed={isPinned} onClick={() => togglePin(t.id)}
          className={`side-pin-btn${isPinned ? ' is-pinned' : ''}`}>📌</button>
      </div>
    )
  }

  return (
    <>
      {groups.pinned.map((t) => row(t, true))}
      {groups.used.map((t) => row(t, false))}
      {groups.more.length ? (
        <button type="button" data-testid="smart-cardtype-more" className="basic-project-tab-btn" onClick={() => setMoreOpen((o) => !o)} aria-expanded={moreOpen}>
          <span className="side-item-icon" aria-hidden>{moreOpen ? '▾' : '▸'}</span>
          <span className="side-item-label-muted">More ({groups.more.length})</span>
        </button>
      ) : null}
      {moreOpen ? groups.more.map((t) => row(t, false)) : null}
    </>
  )
}
