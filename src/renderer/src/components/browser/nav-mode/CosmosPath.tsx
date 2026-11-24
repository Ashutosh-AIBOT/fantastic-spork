import React from 'react'
import { armsOf, galaxies, planetsOf, systemsOf, type CosmosItem } from '../../../../../shared/cosmos'
import { UNIVERSE } from '../../../../../shared/cosmos-info'
import { useInfoShown } from './InfoSection'
import { useCanLive, useCosmos, useObservatory, useShowsPeople } from '../../../lib/cosmos'
import { useCosmosInfo } from '../../../lib/cosmos-info'
import { useSpecialCardUi, type CosmosLevel } from '../../../lib/special-card-ui'
import { NavModeButton } from './NavModeButton'
import { Observatory } from './Observatory'
import type { SetupNav } from '../../welcome'
import { PeopleButton } from './PeopleButton'
import { SystemButton } from './SystemButton'
import { VoidButton } from '../../void'
import { Dropdown, DropdownItem, SlotFade } from '../../dropdown'

const ICON = { Galaxy: '🌌', 'Spiral Arm': '🌀', 'Star System': '⭐', Planet: '🪐' } as const
type Label = keyof typeof ICON

const LEVEL: Record<Label, number> = { Galaxy: 1, 'Spiral Arm': 2, 'Star System': 3, Planet: 4 }

interface ParentCardBtn {
  level: CosmosLevel
  icon: string
  label: string
}

/** One place dropdown. `parentCard` at the top opens the dedicated card for the item chosen in the dropdown before it. */
function Level({ label, items, value, onPick, locked, info, parentCard }: { label: Label; items: readonly CosmosItem[]; value: string; onPick: (id: string) => void; locked?: boolean; info?: string | null; parentCard?: ParentCardBtn }): React.JSX.Element | null {
  const shown = useInfoShown(info ?? null)
  if (items.length === 0) return null
  const cur = items.find((i) => i.id === value) ?? items[0]!
  const you = (i: CosmosItem): React.JSX.Element | null => i.ours ? <span role="img" aria-label="You are here" title="You are here" className="cosmos-you" data-testid="cosmos-you" style={{ color: '#3ecf8e', marginLeft: 6 }}>●</span> : null
  return (
    <Dropdown testId={`cosmos-${label.toLowerCase().replace(' ', '-')}`} ariaLabel={`${label} selector`} title={`Choose ${label.toLowerCase()}`} infoLevel={LEVEL[label]} containerClass="cosmos-level" locked={locked} noArrow={locked}
      icon={shown?.icon ?? cur.icon ?? ICON[label]} label={shown?.short ?? cur.name} badge={shown ? null : you(cur)}>
      {(close) => (
        <>
          {!locked && parentCard ? (
            <DropdownItem
              testId={`cosmos-card-open-${parentCard.level === 'void_instance' ? 'void01' : parentCard.level}`}
              radio={false}
              onSelect={() => {
                void window.api?.profiles?.setEmbedVisible?.(false)
                void window.api?.profiles?.clearCardSlackEmbed?.()
                useSpecialCardUi.getState().openCosmosCard(parentCard.level, 'overview')
                close()
              }}
            >
              {parentCard.icon} {parentCard.label}
            </DropdownItem>
          ) : null}
          <div className="cosmic-navbar-dropdown-header">{label}</div>
          {items.map((i) => (
            <DropdownItem key={i.id} selected={!shown && i.id === cur.id} onSelect={() => { useSpecialCardUi.getState().closeSpecialCard(); onPick(i.id); close() }}>
              {i.icon ?? ICON[label]} {i.name}{you(i)}{i.stars?.length ? <small style={{ display: 'block', opacity: 0.6 }}>{i.stars.join(', ')}</small> : null}
            </DropdownItem>
          ))}
        </>
      )}
    </Dropdown>
  )
}

/** The cosmic buttons before the working space: Galaxy → Spiral Arm → Star System → Planet. Each list depends on the choice before it, and a level with nothing real below it is not shown. Home / Working Space appears only on Earth. */
export function CosmosPath({ setup }: { setup?: SetupNav | null }): React.JSX.Element {
  const { path, pick } = useCosmos()
  const shows = useShowsPeople()
  const view = useObservatory((s) => s.view)
  const peopleView = view === 'people' || view === 'voidplans'
  const canLive = useCanLive()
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
  const galaxyName = galaxies().find((g) => g.id === path.galaxy)?.name ?? 'Milky Way'
  const armName = armsOf(path.galaxy).find((a) => a.id === path.arm)?.name ?? 'Orion Arm'
  const systemName = systemsOf(path.arm).find((s) => s.id === path.system)?.name ?? 'Solar System'
  return (
    <>
      <VoidButton />
      <Level label="Galaxy" items={galaxies()} value={path.galaxy} onPick={(id) => { useCosmosInfo.getState().close(); pick('galaxy', id) }} info={UNIVERSE} parentCard={{ level: 'void_instance', icon: '◉', label: 'Void 01 Card' }} />
      <Level label="Spiral Arm" items={armsOf(path.galaxy)} value={path.arm} onPick={(id) => { useCosmosInfo.getState().close(); pick('arm', id) }} info={path.galaxy} parentCard={{ level: 'galaxy', icon: '🌌', label: `Galaxy Card: ${galaxyName}` }} />
      <Level label="Star System" items={systemsOf(path.arm)} value={path.system} onPick={(id) => { useCosmosInfo.getState().close(); pick('system', id) }} info={path.arm} parentCard={{ level: 'arm', icon: '🌀', label: `Spiral Arm Card: ${armName}` }} />
      <Level label="Planet" items={planetsOf(path.system)} value={path.planet} onPick={(id) => { useCosmosInfo.getState().close(); pick('planet', id) }} info={path.system} parentCard={{ level: 'system', icon: '☀️', label: systemName === 'Solar System' ? 'Solar System Card' : `Star System Card: ${systemName}` }} />
      <Observatory />
      {peopleView && path.planet ? <SlotFade><PeopleButton info={path.planet} /></SlotFade> : null}
      {view === 'system' && canLive && path.planet ? <SlotFade><SystemButton /></SlotFade> : null}
      {shows ? <SlotFade><NavModeButton /></SlotFade> : null}
    </>
  )
}
