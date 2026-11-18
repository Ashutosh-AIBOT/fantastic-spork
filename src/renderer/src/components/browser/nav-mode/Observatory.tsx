import React, { useEffect, useRef, useState } from 'react'
import { factsOf } from '../../../../../shared/planet-facts'
import { planetsOf } from '../../../../../shared/cosmos'
import { useCosmos } from '../../../lib/cosmos'
import { ModalShell } from '../../../layout/ModalShell'
import { PlanetGrowthPage, PlanetPeople, PlanetStats, SourceNote } from './PlanetPages'

const PAGES = [
  { id: 'stats', icon: '📊', name: 'Planet Stats' },
  { id: 'people', icon: '👥', name: 'Planet People' },
  { id: 'growth', icon: '📈', name: 'Planet Growth' }
] as const
type PageId = (typeof PAGES)[number]['id']

/** The Observatory dropdown after the planet: three pages about the chosen planet, each opening in a window. Shown only when a planet is chosen. */
export function Observatory(): React.JSX.Element | null {
  const { galaxy: _g, system, planet } = useCosmos((s) => s.path)
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState<PageId | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent): void => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent): void => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  const current = planetsOf(system).find((p) => p.id === planet)
  if (!current) return null
  const facts = factsOf(current.id)
  const shown = PAGES.find((p) => p.id === page)
  return (
    <div className="cosmic-navbar-selector-container" ref={ref}>
      <button type="button" className="cosmic-navbar-selector-btn is-active" aria-label="Observatory selector" aria-expanded={open} data-testid="observatory-btn" title={`Observatory: facts about ${current.name}`} onClick={() => setOpen((o) => !o)}>
        <span className="cosmic-navbar-selector-icon">🔭</span>
        <span className="cosmic-navbar-selector-label">Observatory</span>
        <span className="cosmic-navbar-selector-arrow">▾</span>
      </button>
      {open ? (
        <div className="cosmic-navbar-dropdown-menu" role="menu">
          <div className="cosmic-navbar-dropdown-header">Observatory · {current.name}</div>
          {PAGES.map((p) => (
            <button key={p.id} type="button" role="menuitem" data-testid={`observatory-${p.id}`} className="cosmic-navbar-dropdown-item" onClick={() => { setPage(p.id); setOpen(false) }}>
              <span>{p.icon} {p.name}</span>
            </button>
          ))}
        </div>
      ) : null}
      {shown ? (
        <ModalShell title={shown.name} icon={shown.icon} subtitle={current.name} label={`${shown.name} of ${current.name}`} onClose={() => setPage(null)}>
          <div data-testid={`observatory-page-${shown.id}`} style={{ padding: '4px 8px' }}>
            {shown.id === 'stats' ? <PlanetStats facts={facts} /> : shown.id === 'people' ? <PlanetPeople facts={facts} /> : <PlanetGrowthPage facts={facts} />}
            <SourceNote />
          </div>
        </ModalShell>
      ) : null}
    </div>
  )
}
