import React, { useEffect, useRef, useState } from 'react'
import { armsOf, galaxies, planetsOf, systemsOf, type CosmosItem } from '../../../../../shared/cosmos'
import { UNIVERSE, hasInfo, labelsOf, type InfoPage, type InfoScope } from '../../../../../shared/cosmos-info'
import { useCosmos, useObservatory, useShowsPeople } from '../../../lib/cosmos'
import { useCosmosInfo } from '../../../lib/cosmos-info'
import { NavModeButton } from './NavModeButton'
import { Observatory } from './Observatory'
import type { SetupNav } from '../../welcome'
import { PeopleButton } from './PeopleButton'

const ICON = { Galaxy: '🌌', 'Spiral Arm': '🌀', 'Star System': '⭐', Planet: '🪐' } as const
type Label = keyof typeof ICON

function Level({ label, items, value, onPick, locked, header, shown }: { label: Label; items: readonly CosmosItem[]; value: string; onPick: (id: string) => void; locked?: boolean; header?: (close: () => void) => React.ReactNode; /** What the button shows instead of the chosen item, for example while the Universe About page is open. */ shown?: { icon: string; short: string } | null }): React.JSX.Element | null {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent): void => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent): void => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  if (items.length === 0) return null
  const cur = items.find((i) => i.id === value) ?? items[0]!
  const you = (i: CosmosItem): React.JSX.Element | null => i.ours ? <span role="img" aria-label="You are here" title="You are here" className="cosmos-you" data-testid="cosmos-you" style={{ color: '#3ecf8e', marginLeft: 6 }}>●</span> : null
  return (
    <div className="cosmic-navbar-selector-container cosmos-level" ref={ref}>
      <button type="button" className="cosmic-navbar-selector-btn is-active" aria-label={`${label} selector`} aria-expanded={open} data-testid={`cosmos-${label.toLowerCase().replace(' ', '-')}`} title={`Choose ${label.toLowerCase()}`} onClick={() => { if (!locked) setOpen((o) => !o) }}>
        <span className="cosmic-navbar-selector-icon">{shown?.icon ?? cur.icon ?? ICON[label]}</span>
        <span className="cosmic-navbar-selector-label">{shown?.short ?? cur.name}</span>{shown ? null : you(cur)}
        {locked ? null : <span className="cosmic-navbar-selector-arrow">▾</span>}
      </button>
      {open && !locked ? (
        <div className="cosmic-navbar-dropdown-menu" role="menu">
          {header?.(() => setOpen(false))}
          <div className="cosmic-navbar-dropdown-header">{label}</div>
          {items.map((i) => (
            <button key={i.id} type="button" role="menuitemradio" aria-checked={!shown && i.id === cur.id} className={`cosmic-navbar-dropdown-item${!shown && i.id === cur.id ? ' is-selected' : ''}`} onClick={() => { onPick(i.id); setOpen(false) }}>
              <span>{i.icon ?? ICON[label]} {i.name}{you(i)}{i.stars?.length ? <small style={{ display: 'block', opacity: 0.6 }}>{i.stars.join(', ')}</small> : null}</span>
              {!shown && i.id === cur.id ? <span className="cosmic-navbar-check">✓</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

/** The cosmic buttons before the working space: Galaxy → Spiral Arm → Star System → Planet. Each list depends on the choice before it, and a level with nothing real below it is not shown. Home / Working Space appears only on Earth. */
/** The Information section at the top of a dropdown: two buttons (About and Health) that open full-screen pages about the universe (Galaxy dropdown) or about the chosen galaxy (Spiral Arm dropdown). The open one is ticked. */
function infoSection(scope: InfoScope, close: () => void, openScope: InfoScope, openPage: InfoPage | null): React.ReactNode {
  return (
    <div className="cosmos-info-section" data-testid={`cosmos-info-section-${scope}`}>
      <div className="cosmic-navbar-dropdown-header">Information</div>
      {(['about', 'health'] as const).map((page) => {
        const labels = labelsOf(scope, page)
        const on = openPage === page && openScope === scope
        return (
          <button key={page} type="button" role="menuitemradio" aria-checked={on} className={`cosmic-navbar-dropdown-item${on ? ' is-selected' : ''}`} data-testid={`cosmos-info-${scope === UNIVERSE ? '' : 'galaxy-'}${page}`} onClick={() => { close(); useCosmosInfo.getState().open(scope, page) }}>
            <span>{labels.icon} {labels.menu}</span>{on ? <span className="cosmic-navbar-check">✓</span> : null}
          </button>
        )
      })}
    </div>
  )
}

export function CosmosPath({ setup }: { setup?: SetupNav | null }): React.JSX.Element {
  const { path, pick } = useCosmos()
  const shows = useShowsPeople()
  const peopleView = useObservatory((s) => s.view) === 'people'
  const { scope: infoScope, page: infoPage } = useCosmosInfo()
  if (setup) {
    // First-time setup: only what the new member has chosen so far shows, read-only; the welcome page is where choices are made.
    const { place } = setup
    return (
      <>
        {place.galaxy ? <Level label="Galaxy" items={galaxies()} value={place.galaxy} onPick={() => undefined} locked /> : null}
        {place.arm ? <Level label="Spiral Arm" items={armsOf(place.galaxy ?? '')} value={place.arm} onPick={() => undefined} locked /> : null}
        {place.system ? <Level label="Star System" items={systemsOf(place.arm ?? '')} value={place.system} onPick={() => undefined} locked /> : null}
        {place.planet ? <Level label="Planet" items={planetsOf(place.system ?? '')} value={place.planet} onPick={() => undefined} locked /> : null}
        {setup.hasPerson ? <PeopleButton /> : null}
      </>
    )
  }
  return (
    <>
      <Level label="Galaxy" items={galaxies()} value={path.galaxy} onPick={(id) => { useCosmosInfo.getState().close(); pick('galaxy', id) }} header={(close) => infoSection(UNIVERSE, close, infoScope, infoPage)} shown={infoPage && infoScope === UNIVERSE ? labelsOf(UNIVERSE, infoPage) : null} />
      <Level label="Spiral Arm" items={armsOf(path.galaxy)} value={path.arm} onPick={(id) => { useCosmosInfo.getState().close(); pick('arm', id) }} header={hasInfo(path.galaxy) ? (close) => infoSection(path.galaxy, close, infoScope, infoPage) : undefined} shown={infoPage && infoScope === path.galaxy ? labelsOf(path.galaxy, infoPage) : null} />
      <Level label="Star System" items={systemsOf(path.arm)} value={path.system} onPick={(id) => pick('system', id)} />
      <Level label="Planet" items={planetsOf(path.system)} value={path.planet} onPick={(id) => pick('planet', id)} />
      <Observatory />
      {peopleView && path.planet ? <PeopleButton /> : null}
      {shows ? <NavModeButton /> : null}
    </>
  )
}
