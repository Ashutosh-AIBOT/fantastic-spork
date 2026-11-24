import React from 'react'
import { armsOf, galaxies, planetsOf, systemsOf, type CosmosItem } from '../../../../../shared/cosmos'
import { UNIVERSE, hasInfo } from '../../../../../shared/cosmos-info'
import { InfoSection, useInfoShown } from './InfoSection'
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
const CARD_LEVEL: Partial<Record<Label, CosmosLevel>> = { 'Spiral Arm': 'arm', 'Star System': 'system' }

/** One place dropdown. `info` is what the Information section at its top is about: what was chosen in the dropdown before it (the universe for Galaxy, the galaxy for Spiral Arm, and so on). */
function Level({ label, items, value, onPick, locked, info, parentGalaxyName }: { label: Label; items: readonly CosmosItem[]; value: string; onPick: (id: string) => void; locked?: boolean; info?: string | null; parentGalaxyName?: string }): React.JSX.Element | null {
  const shown = useInfoShown(info ?? null)
  const cardLevel = CARD_LEVEL[label]
  if (items.length === 0) return null
  const cur = items.find((i) => i.id === value) ?? items[0]!
  const you = (i: CosmosItem): React.JSX.Element | null => i.ours ? <span role="img" aria-label="You are here" title="You are here" className="cosmos-you" data-testid="cosmos-you" style={{ color: '#3ecf8e', marginLeft: 6 }}>●</span> : null
  const cardLabel = label === 'Star System' && cur.name === 'Solar System' ? 'Solar System Card' : `${label} Card`
  return (
    <Dropdown testId={`cosmos-${label.toLowerCase().replace(' ', '-')}`} ariaLabel={`${label} selector`} title={`Choose ${label.toLowerCase()}`} infoLevel={LEVEL[label]} containerClass="cosmos-level" locked={locked} noArrow={locked}
      icon={shown?.icon ?? cur.icon ?? ICON[label]} label={shown?.short ?? cur.name} badge={shown ? null : you(cur)}>
      {(close) => (
        <>
          {label !== 'Galaxy' && label !== 'Spiral Arm' && info && hasInfo(info) ? <InfoSection scope={info} level={LEVEL[label]} close={close} /> : null}
          {!locked && label === 'Galaxy' ? (
            <DropdownItem
              testId="cosmos-card-open-void01"
              radio={false}
              onSelect={() => {
                void window.api?.profiles?.setEmbedVisible?.(false)
                void window.api?.profiles?.clearCardSlackEmbed?.()
                useSpecialCardUi.getState().openCosmosCard('void_instance', 'overview')
                close()
              }}
            >
              ◉ Void 01 Card
            </DropdownItem>
          ) : null}
          {!locked && label === 'Spiral Arm' && parentGalaxyName ? (
            <DropdownItem
              testId="cosmos-card-open-galaxy"
              radio={false}
              onSelect={() => {
                void window.api?.profiles?.setEmbedVisible?.(false)
                void window.api?.profiles?.clearCardSlackEmbed?.()
                useSpecialCardUi.getState().openCosmosCard('galaxy', 'overview')
                close()
              }}
            >
              🌌 Galaxy Card: {parentGalaxyName}
            </DropdownItem>
          ) : null}
          {!locked && cardLevel ? (
            <DropdownItem
              testId={`cosmos-card-open-${cardLevel}`}
              radio={false}
              onSelect={() => {
                void window.api?.profiles?.setEmbedVisible?.(false)
                void window.api?.profiles?.clearCardSlackEmbed?.()
                useSpecialCardUi.getState().openCosmosCard(cardLevel, 'overview')
                close()
              }}
            >
              {cur.icon ?? ICON[label]} {cardLabel}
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
  return (
    <>
      <VoidButton />
      <Level label="Galaxy" items={galaxies()} value={path.galaxy} onPick={(id) => { useCosmosInfo.getState().close(); pick('galaxy', id) }} info={UNIVERSE} />
      <Level label="Spiral Arm" items={armsOf(path.galaxy)} value={path.arm} onPick={(id) => { useCosmosInfo.getState().close(); pick('arm', id) }} info={path.galaxy} parentGalaxyName={galaxies().find((g) => g.id === path.galaxy)?.name ?? 'Milky Way'} />
      <Level label="Star System" items={systemsOf(path.arm)} value={path.system} onPick={(id) => { useCosmosInfo.getState().close(); pick('system', id) }} info={path.arm} />
      <Level label="Planet" items={planetsOf(path.system)} value={path.planet} onPick={(id) => { useCosmosInfo.getState().close(); pick('planet', id) }} info={path.system} />
      <Observatory />
      {peopleView && path.planet ? <SlotFade><PeopleButton info={path.planet} /></SlotFade> : null}
      {view === 'system' && canLive && path.planet ? <SlotFade><SystemButton /></SlotFade> : null}
      {shows ? <SlotFade><NavModeButton /></SlotFade> : null}
    </>
  )
}
