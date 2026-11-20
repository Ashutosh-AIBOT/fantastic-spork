import React, { useEffect, useRef, useState } from 'react'
import { useSystemTree } from '../../../../../cards-collection/freelancer/renderer'
import { SYSTEM_USERS } from '../../../../../shared/system'
import { useSystemUi } from '../../../lib/system-ui'

interface Item { id: string; label: string; on: boolean; pick: () => void; group?: string }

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
        <div className="cosmic-navbar-dropdown-menu" role="menu" style={{ maxHeight: 360, overflowY: "auto" }}>
          {items.map((i, n) => (
            <React.Fragment key={i.id}>
            {i.group && i.group !== items[n - 1]?.group ? <div className="cosmic-navbar-dropdown-header"><span className="cosmic-navbar-header-title">{i.group} ({items.filter((x) => x.group === i.group).length})</span></div> : null}
            <button type="button" role="menuitemradio" aria-checked={i.on} data-testid={`${testid}-${i.id}`} className={`cosmic-navbar-dropdown-item${i.on ? ' is-selected' : ''}`} onClick={() => { i.pick(); setOpen(false) }}>
              <span>{i.label}</span>{i.on ? <span className="cosmic-navbar-check">✓</span> : null}
            </button>
            </React.Fragment>
          ))}
        </div>
      ) : null}
    </div>
  )
}

/** After a System user is chosen: the same dropdowns a People account has (Working Space, Cards mode, Profile, Domain, Card type, Card). They all open and list everything; what the system fixes is only that nothing can be created, renamed or deleted, and the hub mode is not offered. */
export function SystemNav(): React.JSX.Element | null {
  const { tree } = useSystemTree()
  const { ws, card, domain, setWs, setDomain, setCard } = useSystemUi()
  if (!tree) return null
  const w = tree.workspaces[ws] ?? tree.workspaces[0]
  const user = SYSTEM_USERS[0]
  const cards = w?.cards ?? []
  const domains = [...new Map(cards.map((c) => [c.domain, c.domainName])).entries()]
  const shown = domain === null ? cards : cards.filter((c) => c.domain === domain)
  return (
    <>
      <Drop testid="system-ws" icon="🏢" label={w?.name ?? 'Working Space'} title="System working space" items={tree.workspaces.map((x, i) => ({ id: String(x.group), label: `🏢 ${x.name}`, on: i === ws, pick: () => setWs(i) }))} />
      <Drop testid="system-mode" icon="🗂️" label="Individual Profile Cards" title="Cards mode" items={[{ id: 'individual', label: '🗂️ Individual Profile Cards · one profile and its cards at a time', on: true, pick: () => undefined }, { id: 'hub', label: '🧩 Profile Card Hub · not used by system users', on: false, pick: () => undefined }]} />
      <Drop testid="system-profile" icon="🙂" label={user.name} title="Filter by Profile" items={[{ id: 'all', label: '▦ All Profiles', on: false, pick: () => undefined }, { id: 'domains-lord', label: `${user.icon} ${user.name} · system profile`, on: true, pick: () => undefined }]} />
      <Drop testid="system-domain" icon="🌍" label={domain === null ? 'All Domains' : domains.find(([n]) => n === domain)?.[1] ?? 'All Domains'} title="Show the cards of one knowledge domain" items={[{ id: 'all', label: 'All Domains', on: domain === null, pick: () => setDomain(null) }, ...domains.map(([n, name]) => ({ id: String(n), label: `${n}  ${name}`, on: domain === n, pick: () => setDomain(n) }))]} />
      <Drop testid="system-type" icon="🌐" label="Domain Scraper" title="Card type" items={[{ id: 'domain', label: '🌐 Domain Scraper · made by the system', on: true, pick: () => undefined }]} />
      <Drop testid="system-card" icon="🎴" label={card ? card.section : 'Select Card'} title="System card" items={shown.map((c) => ({ id: c.id, label: `📁 ${c.section} · ${c.sites} websites`, group: c.domainName, on: card?.id === c.id, pick: () => setCard(c) }))} />
    </>
  )
}
