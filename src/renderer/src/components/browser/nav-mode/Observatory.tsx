import React, { useEffect, useRef, useState } from 'react'
import { factsOf } from '../../../../../shared/planet-facts'
import { planetsOf } from '../../../../../shared/cosmos'
import { useCosmos, useCanLive, useObservatory, type ObservatoryView } from '../../../lib/cosmos'
import { ModalShell } from '../../../layout/ModalShell'
import { ComingSoon, PlanetStats } from './PlanetPages'

type Item = { id: ObservatoryView; icon: string; name: string }
/** The Information section: pages about the planet itself. */
const INFO: ReadonlyArray<Item> = [{ id: 'stats', icon: '📊', name: 'Planet Stats' }, { id: 'growth', icon: '📈', name: 'Planet Growth' }]
/** The places of the planet: each one changes the top bar (Earthly Being shows the people, WorldEScrapers the users the system made, Voids Plans a separate world of people, workspaces and cards of its own); the others are coming soon. */
const PLACES: ReadonlyArray<Item> = [
  { id: 'xomni', icon: '🤖', name: 'XomniSystem' },
  { id: 'people', icon: '👥', name: 'Earthly Being' },
  { id: 'system', icon: '🛰️', name: 'WorldEScrapers' },
  { id: 'business', icon: '💼', name: 'EarthlyBusiness' },
  { id: 'voidplans', icon: '◉', name: 'Voids Plans' }
]
const PAGES: ReadonlyArray<Item> = [...INFO, ...PLACES]

/**
 * The Observatory dropdown after the planet: an Information section (Planet Stats, Planet Growth), then XomniSystem, Earthly Being, WorldEScrapers and EarthlyBusiness. Earthly Being shows the People dropdown and, once you have an account, Home, working spaces, profiles and cards (where life is possible); Planet Stats tells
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
  const active = PAGES.find((p) => p.id === view) ?? PLACES[1]!
  const shown = PAGES.find((p) => p.id === page)
  const choose = (id: ObservatoryView): void => {
    setView(id); setOpen(false)
    if (id === 'system' && canLive) { setPage(null); return }
    setPage((id === 'people' || id === 'voidplans') && canLive ? null : id)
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
          <div className="cosmos-info-section" data-testid="observatory-information">
            <div className="cosmic-navbar-dropdown-header">Information</div>
            {INFO.map((p) => (
            <button key={p.id} type="button" role="menuitemradio" aria-checked={p.id === view} data-testid={`observatory-${p.id}`} className={`cosmic-navbar-dropdown-item${p.id === view ? ' is-selected' : ''}`} onClick={() => choose(p.id)}>
              <span>{p.icon} {p.name}</span>{p.id === view ? <span className="cosmic-navbar-check">✓</span> : null}
            </button>
            ))}
          </div>
          <div className="cosmic-navbar-dropdown-header">{current.name}</div>
          {PLACES.map((p) => (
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
