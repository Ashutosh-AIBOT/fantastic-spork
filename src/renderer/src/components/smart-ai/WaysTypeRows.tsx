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
      <div key={t.id} style={{ display: 'flex', alignItems: 'center' }}
        draggable={isPinned} onDragStart={() => setDragging(t.id)} onDragEnd={() => setDragging(null)}
        onDragOver={(e) => { if (isPinned && dragging) e.preventDefault() }} onDrop={() => { if (dragging) move(dragging, t.id); setDragging(null) }}>
        <button type="button" data-testid={`smart-cardtype-${t.id}`} className={`basic-project-tab-btn${selected && active === typeKey ? ' is-active' : ''}`} style={{ flex: 1, minWidth: 0 }} onClick={() => onSelect(projectId, typeKey)} title={t.description}>
          <span style={{ fontSize: 13, lineHeight: 1 }} aria-hidden>{icon}</span>
          <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{rest.join(' ') || t.label}</span>
          {count > 0 ? <span style={{ fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 99, background: `color-mix(in srgb, var(--accent) 20%, transparent)`, color: 'var(--accent-label)' }}>{count}</span> : null}
        </button>
        <button type="button" data-testid={`smart-pin-${t.id}`} aria-label={isPinned ? `Unpin ${t.label}` : `Pin ${t.label}`} aria-pressed={isPinned} onClick={() => togglePin(t.id)}
          style={{ border: 0, background: 'transparent', cursor: 'pointer', fontSize: 11, opacity: isPinned ? 1 : 0.35, padding: '0 4px' }}>📌</button>
      </div>
    )
  }

  return (
    <>
      {groups.pinned.map((t) => row(t, true))}
      {groups.used.map((t) => row(t, false))}
      {groups.more.length ? (
        <button type="button" data-testid="smart-cardtype-more" className="basic-project-tab-btn" onClick={() => setMoreOpen((o) => !o)} aria-expanded={moreOpen}>
          <span style={{ fontSize: 13, lineHeight: 1 }} aria-hidden>{moreOpen ? '▾' : '▸'}</span>
          <span style={{ flex: 1, color: 'var(--text-muted)' }}>More ({groups.more.length})</span>
        </button>
      ) : null}
      {moreOpen ? groups.more.map((t) => row(t, false)) : null}
    </>
  )
}
