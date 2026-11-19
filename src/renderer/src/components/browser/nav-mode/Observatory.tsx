import React, { useEffect, useRef, useState } from 'react'
import { factsOf } from '../../../../../shared/planet-facts'
import { planetsOf } from '../../../../../shared/cosmos'
import { useCosmos, useCanLive, useObservatory, type ObservatoryView } from '../../../lib/cosmos'
import { ModalShell } from '../../../layout/ModalShell'
import { useSystemUi } from '../../../lib/system-ui'
import { ComingSoon, PlanetStats } from './PlanetPages'

const PAGES: ReadonlyArray<{ id: ObservatoryView; icon: string; name: string }> = [
  { id: 'stats', icon: '📊', name: 'Planet Stats' },
  { id: 'people', icon: '👥', name: 'Planet People' },
  { id: 'system', icon: '🛰️', name: 'System' },
  { id: 'growth', icon: '📈', name: 'Planet Growth' }
]

/**
 * The Observatory dropdown after the planet. Planet People shows the People dropdown and, once you have an account, Home, working spaces, profiles and cards (where life is possible); Planet Stats tells
 * about the planet; Planet Growth is coming soon. Anything not written yet, and People anywhere but Earth, says "Coming soon".
 */
export function Observatory(): React.JSX.Element | null {
  const { system, planet } = useCosmos((s) => s.path)
  const { view, setView } = useObservatory()
  const canLive = useCanLive()
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState<ObservatoryView | null>(null)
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
  const active = PAGES.find((p) => p.id === view) ?? PAGES[1]!
  const shown = PAGES.find((p) => p.id === page)
  const choose = (id: ObservatoryView): void => {
    setView(id); setOpen(false)
    if (id === 'system' && canLive) { setPage(null); useSystemUi.getState().show(); return }
    setPage(id === 'people' && canLive ? null : id)
  }
  return (
    <div className="cosmic-navbar-selector-container" data-info-level={5} ref={ref}>
      <button type="button" className="cosmic-navbar-selector-btn is-active" aria-label="Observatory selector" aria-expanded={open} data-testid="observatory-btn" title={`Observatory: ${current.name}`} onClick={() => setOpen((o) => !o)}>
        <span className="cosmic-navbar-selector-icon">{active.icon}</span>
        <span className="cosmic-navbar-selector-label">{active.name}</span>
        <span className="cosmic-navbar-selector-arrow">▾</span>
      </button>
      {open ? (
        <div className="cosmic-navbar-dropdown-menu" role="menu">
          <div className="cosmic-navbar-dropdown-header">Observatory · {current.name}</div>
          {PAGES.map((p) => (
            <button key={p.id} type="button" role="menuitemradio" aria-checked={p.id === view} data-testid={`observatory-${p.id}`} className={`cosmic-navbar-dropdown-item${p.id === view ? ' is-selected' : ''}`} onClick={() => choose(p.id)}>
              <span>{p.icon} {p.name}</span>{p.id === view ? <span className="cosmic-navbar-check">✓</span> : null}
            </button>
          ))}
        </div>
      ) : null}
      {shown ? (
        <ModalShell title={shown.name} icon={shown.icon} subtitle={current.name} label={`${shown.name} of ${current.name}`} onClose={() => setPage(null)}>
          <div data-testid={`observatory-page-${shown.id}`} style={{ padding: '4px 8px' }}>
            {shown.id === 'stats' ? <PlanetStats facts={factsOf(current.id)} /> : <ComingSoon />}
          </div>
        </ModalShell>
      ) : null}
    </div>
  )
}
