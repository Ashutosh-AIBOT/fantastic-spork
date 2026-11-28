import React, { useState } from 'react'
import { BASE_CARD_LEVELS, type CardLevelId } from '../../../../../shared/card-levels'
import type { Company } from '../../../../../shared/company-contract'
import { armsOf, galaxies, planetsOf, systemsOf, type CosmosItem } from '../../../../../shared/cosmos'
import { UNIVERSE } from '../../../../../shared/cosmos-info'
import {
  getMergedArms,
  getMergedCelestials,
  getMergedGalaxies,
  getMergedSystems,
  getMergedVoids,
  useCelestialStore
} from '../../../lib/celestial-store'
import { useCanLive, useCosmos, useObservatory, useShowsPeople } from '../../../lib/cosmos'
import { useReached } from '../../../lib/nav-chain'
import { useCosmosInfo } from '../../../lib/cosmos-info'
import { useSpecialCardUi, type CosmosLevel } from '../../../lib/special-card-ui'
import { useVoidUi } from '../../../lib/void-ui'
import { Dropdown, DropdownCardHeader, DropdownCreate, DropdownItem, DropdownRowContent, DropdownSearch, DropdownSection, SlotFade, useDropdownFilter } from '../../dropdown'
import { VoidButton } from '../../void'
import type { SetupNav } from '../../welcome'
import { CelestialBodyButton } from './CelestialBodyButton'
import { CreateCelestialModal } from './CreateCelestialModal'
import { useInfoShown } from './InfoSection'
import { NavModeButton } from './NavModeButton'
import { Observatory } from './Observatory'
import { PeopleButton } from './PeopleButton'
import { SystemButton } from './SystemButton'

const ICON = { Galaxy: '🌌', 'Spiral Arm': '🌀', 'Star System': '⭐', Planet: '🪐' } as const
type Label = keyof typeof ICON
const LEVEL: Record<Label, number> = { Galaxy: 1, 'Spiral Arm': 2, 'Star System': 3, Planet: 4 }
const CARD_LEVEL: Record<Label, Extract<CardLevelId, 'L3' | 'L4' | 'L5' | 'L6'>> = {
  Galaxy: 'L3',
  'Spiral Arm': 'L4',
  'Star System': 'L5',
  Planet: 'L6'
}

interface ParentCardBtn {
  level: CosmosLevel
  icon: string
  label: string
  /** The card's own name (the label without the level and "Card"). */
  name?: string
}

/** The level id of each cosmos card, for the dropdown's level chip, type and colour. */
const CARD_OF: Partial<Record<CosmosLevel, CardLevelId>> = { void: 'L1', void_instance: 'L2', galaxy: 'L3', arm: 'L4', system: 'L5' }

/** One place dropdown. `parentCard` at the top opens the dedicated card for the item shown on this pill, and lists `L(k+1)` options below. */
function Level({
  label,
  items,
  value,
  onPick,
  locked,
  info,
  parentCard,
  parentId,
  parentName,
  pillIcon,
  pillLabel,
  sectionHeader,
  createLabel
}: {
  label: Label
  items: readonly CosmosItem[]
  value: string
  onPick: (id: string) => void
  locked?: boolean
  info?: string | null
  parentCard?: ParentCardBtn
  parentId?: string | null
  parentName?: string
  pillIcon?: string
  pillLabel?: string
  sectionHeader?: string
  createLabel?: string
}): React.JSX.Element | null {
  const shown = useInfoShown(info ?? null)
  const [creating, setCreating] = useState(false)
  const filter = useDropdownFilter(items, (i) => `${i.name} ${i.stars?.join(' ') ?? ''}`)
  if (items.length === 0 && !parentId) return null
  if (items.length === 0 && locked) return null
  const cur = value ? items.find((i) => i.id === value) ?? null : null
  const you = (i: CosmosItem): React.JSX.Element | null =>
    i.ours ? <span role="img" aria-label="You are here" title="You are here" className="cosmos-you" data-testid="cosmos-you" style={{ color: 'var(--success)', marginLeft: 6 }}>●</span> : null

  return (
    <Dropdown
      testId={`cosmos-${label.toLowerCase().replace(' ', '-')}`}
      ariaLabel={`${label} selector`}
      title={pillLabel ?? `Choose ${label.toLowerCase()}`}
      infoLevel={LEVEL[label]}
      containerClass="cosmos-level"
      locked={locked}
      noArrow={locked}
      active={Boolean(pillLabel) || Boolean(cur)}
      icon={shown?.icon ?? pillIcon ?? cur?.icon ?? ICON[label]}
      label={shown?.short ?? pillLabel ?? cur?.name ?? `Select ${label}`}
      badge={shown || pillLabel || !cur ? null : you(cur)}
      after={
        creating ? (
          <CreateCelestialModal
            level={CARD_LEVEL[label]}
            parentId={parentId ?? null}
            parentName={parentName}
            onCreated={(id) => {
              useSpecialCardUi.getState().closeSpecialCard()
              onPick(id)
            }}
            onClose={() => setCreating(false)}
          />
        ) : null
      }
    >
      {(close) => (
        <>
          {!locked && parentCard ? (() => {
            const lv = CARD_OF[parentCard.level] ?? 'L1'
            return (
              <DropdownCardHeader
                testId={`cosmos-card-open-${parentCard.level === 'void_instance' ? 'void01' : parentCard.level}`}
                level={lv} icon={parentCard.icon} name={parentCard.name ?? parentCard.label} type={BASE_CARD_LEVELS[lv].title} accent={BASE_CARD_LEVELS[lv].accent}
                onOpen={() => {
                  void window.api?.profiles?.setEmbedVisible?.(false)
                  void window.api?.profiles?.clearCardSlackEmbed?.()
                  useSpecialCardUi.getState().openCosmosCard(parentCard.level, 'overview')
                  close()
                }}
              />
            )
          })() : null}
          <DropdownSection title={(sectionHeader ?? label).replace(/\s*\(L\d+\)$/, '')} count={items.length} />
          {filter.searchable ? <DropdownSearch query={filter.query} setQuery={filter.setQuery} placeholder={`Search ${items.length} ${label.toLowerCase()}s…`} /> : null}
          {items.length === 0 ? <div className="cosmic-navbar-dropdown-empty">No {label.toLowerCase()}s yet.</div> : null}
          {filter.searchable && filter.shown.length === 0 ? <div className="cosmic-navbar-dropdown-empty">Nothing matches.</div> : null}
          {filter.shown.map((i) => (
            <DropdownItem
              key={i.id}
              testId={`cosmos-item-${i.id}`}
              selected={!shown && Boolean(cur) && i.id === cur!.id}
              onSelect={() => {
                useSpecialCardUi.getState().closeSpecialCard()
                onPick(i.id)
                close()
              }}
            >
              <DropdownRowContent icon={i.icon ?? ICON[label]} name={i.name} extra={you(i)} subtitle={i.stars?.length ? i.stars.join(', ') : undefined} />
            </DropdownItem>
          ))}
          {!locked ? (
            <DropdownCreate
              testId={`cosmos-create-${CARD_LEVEL[label].toLowerCase()}`}
              label={createLabel ?? (label === 'Planet' ? 'Create L6 Body' : `Create ${label}`)}
              onCreate={() => { close(); setCreating(true) }}
            />
          ) : null}
        </>
      )}
    </Dropdown>
  )
}

/** The cosmic buttons before the working space: D1 Void -> D2 Void 01 -> D3 Galaxy -> D4 Spiral Arm -> D5 Star System -> D6 Celestial Body -> D7 Observatory -> D8 Place -> D9 Identity. */
export function CosmosPath({
  setup,
  companies,
  onSelectCompany,
  onCreateCompany
}: {
  setup?: SetupNav | null
  companies?: Company[]
  onSelectCompany?: (company: Company) => void
  onCreateCompany?: (name: string) => Promise<void>
}): React.JSX.Element {
  const { path, observatoryOpen, pick } = useCosmos()
  const shows = useShowsPeople()
  const view = useObservatory((s) => s.view)
  const peopleView = view === 'people' || view === 'voidplans'
  const canLive = useCanLive()
  const voidCurrent = useVoidUi((s) => s.current)
  const entities = useCelestialStore((s) => s.entities)
  const placePicked = useReached('place') // D8 only after a place was picked in D7
  const identityPicked = useReached('identity') // D9 only after an identity was picked in D8

  if (setup) {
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

  const voidName = getMergedVoids(entities).find((v) => v.id === voidCurrent)?.name ?? 'Void 01'
  const galaxiesList = getMergedGalaxies(voidCurrent, entities)
  const armsList = path.galaxy ? getMergedArms(path.galaxy, entities) : []
  const systemsList = path.arm ? getMergedSystems(path.arm, entities) : []
  const celestialsList = path.system ? getMergedCelestials(path.system, entities) : []

  const galaxyObj = galaxiesList.find((g) => g.id === path.galaxy)
  const armObj = armsList.find((a) => a.id === path.arm)
  const systemObj = systemsList.find((s) => s.id === path.system)

  const galaxyName = galaxyObj?.name ?? 'Milky Way'
  const armName = armObj?.name ?? 'Orion Spur'
  const systemName = systemObj?.name ?? 'Solar System'

  return (
    <>
      <VoidButton />
      {voidCurrent ? (
        <Level
          label="Galaxy"
          items={galaxiesList}
          value={path.galaxy}
          onPick={(id) => { useCosmosInfo.getState().close(); pick('galaxy', id) }}
          info={UNIVERSE}
          parentId={voidCurrent}
          parentName={voidName}
          pillIcon="🕳️"
          pillLabel={voidName}
          sectionHeader="Galaxies (L3)"
          createLabel="Create Galaxy"
          parentCard={{ level: 'void_instance', icon: '🕳️', label: `L2 · ${voidName} Card`, name: voidName }}
        />
      ) : null}
      {path.galaxy ? (
        <Level
          label="Spiral Arm"
          items={armsList}
          value={path.arm}
          onPick={(id) => { useCosmosInfo.getState().close(); pick('arm', id) }}
          info={path.galaxy}
          parentId={path.galaxy}
          parentName={galaxyName}
          pillIcon={galaxyObj?.icon ?? '🌀'}
          pillLabel={galaxyName}
          sectionHeader="Spiral Arms (L4)"
          createLabel="Create Spiral Arm"
          parentCard={{ level: 'galaxy', icon: '🌀', label: `L3 · ${galaxyName} Card`, name: galaxyName }}
        />
      ) : null}
      {path.arm ? (
        <Level
          label="Star System"
          items={systemsList}
          value={path.system}
          onPick={(id) => { useCosmosInfo.getState().close(); pick('system', id) }}
          info={path.arm}
          parentId={path.arm}
          parentName={armName}
          pillIcon={armObj?.icon ?? '💫'}
          pillLabel={armName}
          sectionHeader="Star Systems (L5)"
          createLabel="Create Star System"
          parentCard={{ level: 'arm', icon: '💫', label: `L4 · ${armName} Card`, name: armName }}
        />
      ) : null}
      {path.system ? (
        <Level
          label="Planet"
          items={celestialsList}
          value={path.planet}
          onPick={(id) => { useCosmosInfo.getState().close(); pick('planet', id) }}
          info={path.system}
          parentId={path.system}
          parentName={systemName}
          pillIcon={systemObj?.icon ?? '☀️'}
          pillLabel={systemName}
          sectionHeader="Celestial Bodies (L6)"
          createLabel="Create L6 Body"
          parentCard={{ level: 'system', icon: '☀️', label: `L5 · ${systemName} Card`, name: systemName }}
        />
      ) : null}
      {path.planet ? <CelestialBodyButton /> : null}
      {path.planet && observatoryOpen ? <Observatory /> : null}
      {peopleView && path.planet && observatoryOpen && placePicked ? <SlotFade><PeopleButton info={path.planet} /></SlotFade> : null}
      {view === 'system' && canLive && path.planet && observatoryOpen && placePicked ? <SlotFade><SystemButton /></SlotFade> : null}
      {shows && observatoryOpen && identityPicked ? <SlotFade><NavModeButton companies={companies} onSelectCompany={onSelectCompany} onCreateCompany={onCreateCompany} /></SlotFade> : null}
    </>
  )
}
