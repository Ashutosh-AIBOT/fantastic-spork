import React, { useState } from 'react'
import { factsOf } from '../../../../../shared/planet-facts'
import { planetsOf } from '../../../../../shared/cosmos'
import { useCosmos, useCanLive, useObservatory, type ObservatoryView } from '../../../lib/cosmos'
import { switchTo, usePendingSwitch } from '../../../lib/switch'
import { useAgentPages } from '../../../lib/agent-pages'
import { Dropdown, DropdownItem } from '../../dropdown'
import { ModalShell } from '../../../layout/ModalShell'
import { ComingSoon, PlanetStats } from './PlanetPages'

type Item = { id: ObservatoryView; icon: string; name: string }
/** The Information section: pages about the planet itself. */
const INFO: ReadonlyArray<Item> = [{ id: 'stats', icon: '📊', name: 'Planet Stats' }, { id: 'growth', icon: '📈', name: 'Planet Growth' }]
/** The places of the planet: each one changes the top bar (Earthly Being shows the people, WorldEScrapers the users the system made, Voids Plans a separate world of people, workspaces and cards of its own); the others are coming soon. */
const PLACES: ReadonlyArray<Item> = [
  { id: 'people', icon: '👥', name: 'Earthly Being' },
  { id: 'system', icon: '🛰️', name: 'WorldEScrapers' },
  { id: 'xomni', icon: '🤖', name: 'XomniSystem' },
  { id: 'business', icon: '💼', name: 'EarthlyBusiness' },
  { id: 'voidplans', icon: '◉', name: 'Voids Plans' },
  { id: 'starbusiness', icon: '⭐', name: 'Star System Business' },
  { id: 'plans63', icon: '🗓️', name: '63 Years Plans' }
]
const PAGES: ReadonlyArray<Item> = [...INFO, ...PLACES]

/**
 * The Observatory dropdown after the planet: an Information section (Planet Stats, Planet Growth), then XomniSystem, Earthly Being, WorldEScrapers and EarthlyBusiness. Earthly Being shows the People dropdown and, once you have an account, Home, working spaces, profiles and cards (where life is possible); Planet Stats tells
 * about the planet; Planet Growth is coming soon. Anything not written yet, and People anywhere but Earth, says "Coming soon".
 */
export function Observatory(): React.JSX.Element | null {
  const { system, planet } = useCosmos((s) => s.path)
  const view = useObservatory((s) => s.view)
  const pending = usePendingSwitch((s) => s.view)
  const canLive = useCanLive()
  const xomni = useAgentPages((s) => s.xomni)?.scope === 'planet' // Planet Xomni is open: it is the chosen item, and the label says so
  const [page, setPage] = useState<ObservatoryView | null>(null)
  const current = planetsOf(system).find((p) => p.id === planet)
  if (!current) return null
  const active = xomni ? { id: view, icon: '🤖', name: 'Planet Xomni' } : PAGES.find((p) => p.id === view) ?? PLACES[0]!
  const shown = PAGES.find((p) => p.id === page)
  // The choice (label, buttons, page) changes when its data is ready, see `switchTo`.
  const choose = (id: ObservatoryView): void => {
    void switchTo({ view: id }, () => setPage(((id === 'people' || id === 'voidplans' || id === 'system') && canLive) ? null : id))
  }
  const item = (p: Item, close: () => void): React.JSX.Element => (
    <DropdownItem key={p.id} testId={`observatory-${p.id}`} selected={p.id === view && !xomni} pending={p.id === pending} onSelect={() => { choose(p.id); close() }}>{p.icon} {p.name}</DropdownItem>
  )
  return (
    <Dropdown testId="observatory-btn" ariaLabel="Observatory selector" title={`Observatory: ${current.name}`} infoLevel={5} icon={active.icon} label={active.name}
      after={shown ? (
        <ModalShell title={shown.name} icon={shown.icon} subtitle={current.name} label={`${shown.name} of ${current.name}`} onClose={() => setPage(null)}>
          <div data-testid={`observatory-page-${shown.id}`} style={{ padding: '4px 8px' }}>
            {shown.id === 'stats' ? <PlanetStats facts={factsOf(current.id)} /> : <ComingSoon />}
          </div>
        </ModalShell>
      ) : null}>
      {(close) => (
        <>
          <div className="cosmos-info-section" data-testid="observatory-information">
            <div className="cosmic-navbar-dropdown-header">Information</div>
            {INFO.map((p) => item(p, close))}
            <DropdownItem testId="observatory-planet-xomni" selected={xomni} onSelect={() => { useAgentPages.getState().openXomni('planet', 'earth'); close() }}>🤖 Planet Xomni</DropdownItem>
          </div>
          <div className="cosmic-navbar-dropdown-header">{current.name}</div>
          {PLACES.map((p) => item(p, close))}
        </>
      )}
    </Dropdown>
  )
}
