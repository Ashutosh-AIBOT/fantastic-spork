import React, { useEffect, useRef, useState } from 'react'
import { armsOf, galaxies, planetsOf, systemsOf, type CosmosItem } from '../../../../../shared/cosmos'
import { UNIVERSE, hasInfo } from '../../../../../shared/cosmos-info'
import { InfoSection, useInfoShown } from './InfoSection'
import { useCanLive, useCosmos, useObservatory, useShowsPeople } from '../../../lib/cosmos'
import { useCosmosInfo } from '../../../lib/cosmos-info'
import { NavModeButton } from './NavModeButton'
import { Observatory } from './Observatory'
import type { SetupNav } from '../../welcome'
import { PeopleButton } from './PeopleButton'
import { SystemButton } from './SystemButton'
import { useNavMode } from '../../../lib/nav-mode'
import { SystemNav } from './SystemNav'
import { useSystemUi } from '../../../lib/system-ui'

const ICON = { Galaxy: '🌌', 'Spiral Arm': '🌀', 'Star System': '⭐', Planet: '🪐' } as const
type Label = keyof typeof ICON

const LEVEL: Record<Label, number> = { Galaxy: 1, 'Spiral Arm': 2, 'Star System': 3, Planet: 4 }

/** One place dropdown. `info` is what the Information section at its top is about: what was chosen in the dropdown before it (the universe for Galaxy, the galaxy for Spiral Arm, and so on). */
function Level({ label, items, value, onPick, locked, info }: { label: Label; items: readonly CosmosItem[]; value: string; onPick: (id: string) => void; locked?: boolean; info?: string | null }): React.JSX.Element | null {
  const shown = useInfoShown(info ?? null)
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
    <div className="cosmic-navbar-selector-container cosmos-level" data-info-level={LEVEL[label]} ref={ref}>
      <button type="button" className="cosmic-navbar-selector-btn is-active" aria-label={`${label} selector`} aria-expanded={open} data-testid={`cosmos-${label.toLowerCase().replace(' ', '-')}`} title={`Choose ${label.toLowerCase()}`} onClick={() => { if (!locked) setOpen((o) => !o) }}>
        <span className="cosmic-navbar-selector-icon">{shown?.icon ?? cur.icon ?? ICON[label]}</span>
        <span className="cosmic-navbar-selector-label">{shown?.short ?? cur.name}</span>{shown ? null : you(cur)}
        {locked ? null : <span className="cosmic-navbar-selector-arrow">▾</span>}
      </button>
      {open && !locked ? (
        <div className="cosmic-navbar-dropdown-menu" role="menu">
          {info && hasInfo(info) ? <InfoSection scope={info} level={LEVEL[label]} close={() => setOpen(false)} /> : null}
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
export function CosmosPath({ setup }: { setup?: SetupNav | null }): React.JSX.Element {
  const { path, pick } = useCosmos()
  const shows = useShowsPeople()
  const view = useObservatory((s) => s.view)
  const peopleView = view === 'people'
  const canLive = useCanLive()
  const systemOn = useSystemUi((s) => s.active)
  const navMode = useNavMode((s) => s.mode)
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
      <Level label="Galaxy" items={galaxies()} value={path.galaxy} onPick={(id) => { useCosmosInfo.getState().close(); pick('galaxy', id) }} info={UNIVERSE} />
      <Level label="Spiral Arm" items={armsOf(path.galaxy)} value={path.arm} onPick={(id) => { useCosmosInfo.getState().close(); pick('arm', id) }} info={path.galaxy} />
      <Level label="Star System" items={systemsOf(path.arm)} value={path.system} onPick={(id) => { useCosmosInfo.getState().close(); pick('system', id) }} info={path.arm} />
      <Level label="Planet" items={planetsOf(path.system)} value={path.planet} onPick={(id) => { useCosmosInfo.getState().close(); pick('planet', id) }} info={path.system} />
      <Observatory />
      {peopleView && path.planet ? <PeopleButton info={path.planet} /> : null}
      {view === 'system' && canLive && path.planet ? <SystemButton /> : null}
      {view === 'system' && canLive && path.planet && systemOn ? <><NavModeButton />{navMode === 'company' ? <SystemNav /> : null}</> : null}
      {shows ? <NavModeButton /> : null}
    </>
  )
}
