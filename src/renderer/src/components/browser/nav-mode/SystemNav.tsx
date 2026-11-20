import React, { useEffect, useRef, useState } from 'react'
import { useSystemTree } from '../../../../../cards-collection/freelancer/renderer'
import { SYSTEM_USERS } from '../../../../../shared/system'
import { useSystemUi } from '../../../lib/system-ui'

interface Item { id: string; label: string; on: boolean; pick: () => void }

function Drop({ testid, icon, label, title, items, fixed }: { testid: string; icon: string; label: string; title: string; items: Item[]; fixed?: boolean }): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent): void => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent): void => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  return (
    <div className="cosmic-navbar-selector-container" ref={ref}>
      <button type="button" className="cosmic-navbar-selector-btn is-active" aria-label={title} aria-expanded={open} data-testid={testid} title={title} onClick={() => { if (!fixed) setOpen((o) => !o) }}>
        <span className="cosmic-navbar-selector-icon">{icon}</span><span className="cosmic-navbar-selector-label">{label}</span>{fixed ? null : <span className="cosmic-navbar-selector-arrow">▾</span>}
      </button>
      {open ? (
        <div className="cosmic-navbar-dropdown-menu" role="menu">
          {items.map((i) => (
            <button key={i.id} type="button" role="menuitemradio" aria-checked={i.on} data-testid={`${testid}-${i.id}`} className={`cosmic-navbar-dropdown-item${i.on ? ' is-selected' : ''}`} onClick={() => { i.pick(); setOpen(false) }}>
              <span>{i.label}</span>{i.on ? <span className="cosmic-navbar-check">✓</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

/** After a System user is chosen: its Working Space (the 13 workspaces), Profile (the user itself, fixed) and Card dropdowns, the way a People account has them. Nothing can be created, renamed or deleted here. */
export function SystemNav(): React.JSX.Element | null {
  const { tree } = useSystemTree()
  const { ws, card, setWs, setCard } = useSystemUi()
  if (!tree) return null
  const w = tree.workspaces[ws] ?? tree.workspaces[0]
  const user = SYSTEM_USERS[0]
  return (
    <>
      <Drop testid="system-ws" icon="🏢" label={w?.name ?? 'Working Space'} title="System working space" items={tree.workspaces.map((x, i) => ({ id: String(x.group), label: `🏢 ${x.name}`, on: i === ws, pick: () => setWs(i) }))} />
      <Drop testid="system-profile" icon={user.icon} label={user.name} title="System profile" items={[]} fixed />
      <Drop testid="system-card" icon="🗂️" label={card ? `${card.domainName} · ${card.section}` : 'Choose a card'} title="System card" items={(w?.cards ?? []).map((c) => ({ id: c.id, label: `🗂️ ${c.domainName} · ${c.section}`, on: card?.id === c.id, pick: () => setCard(c) }))} />
    </>
  )
}
