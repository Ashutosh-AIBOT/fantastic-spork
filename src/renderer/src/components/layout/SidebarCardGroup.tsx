import type React from 'react'
/** One group of cards in the Cosmic sidebar: a header with the count, then a button per card. */
export function SidebarCardGroup({ title, icon, cards, activeId, onSelect }: {
  title: string
  icon: string
  cards: ReadonlyArray<{ id: string; name: string }>
  activeId: string | null | undefined
  onSelect: (id: string) => void
}): React.JSX.Element | null {
  if (cards.length === 0) return null
  return (
    <div>
      <div className="cosmic-card-group-header"><span>{title}</span><span>{cards.length}</span></div>
      {cards.map((card) => (
        <button key={card.id} type="button" onClick={() => onSelect(card.id)} className={`cosmic-card-item ${card.id === activeId ? 'is-active' : ''}`}>
          <span style={{ fontSize: '12px' }}>{icon}</span>
          <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{card.name}</span>
        </button>
      ))}
    </div>
  )
}
