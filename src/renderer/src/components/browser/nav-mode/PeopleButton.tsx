import React, { useMemo, useState } from 'react'
import { flagOf } from '../../../../../shared/countries'
import { useCosmos, useObservatory } from '../../../lib/cosmos'
import { usePeople, usePersonOn } from '../../../lib/people'
import { useCosmosInfo } from '../../../lib/cosmos-info'
import { VOIDS_PEOPLE } from '../../../../../voidsplan'
import { openProfileHomeCardOnly } from '../../../lib/profile-home-open'
import { useSpecialCardUi } from '../../../lib/special-card-ui'
import { Dropdown, DropdownItem } from '../../dropdown'
import { CreateAccount } from './CreateAccount'
import { useInfoShown } from './InfoSection'

/** The People dropdown after Planet People: active Place Card at top, then people living on the chosen planet and Create account. */
export function PeopleButton({ info }: { info?: string }): React.JSX.Element {
  const shown = useInfoShown(info ?? null)
  const planet = useCosmos((s) => s.path.planet)
  const obsView = useObservatory((s) => s.view)
  const placeId = obsView === 'voidplans' ? 'voidplans' : 'people'
  const placeIcon = placeId === 'voidplans' ? '◉' : '👥'
  const placeName = placeId === 'voidplans' ? 'Voids Plans' : 'Earthly Being'
  const placeLabel = placeId === 'voidplans' ? '◉ L7 · Voids Plans Card' : '👥 L7 · Earthly Being Card'
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const specialPlace = useSpecialCardUi((s) => s.placeId)
  const everyone = usePeople((s) => s.people)
  const here = useMemo(() => everyone.filter((p) => p.planetId === planet), [everyone, planet])
  const voidsIds = useMemo(() => new Set<string>(VOIDS_PEOPLE.map((v) => v.id)), [])
  const visiblePeople = useMemo(
    () => (obsView === 'voidplans' ? here : here.filter((p) => !voidsIds.has(p.id))),
    [obsView, here, voidsIds]
  )
  const setActive = usePeople((s) => s.setActive)
  const active = usePersonOn(planet)
  const [creating, setCreating] = useState(false)
  const others = useMemo(
    () => (obsView === 'voidplans' ? VOIDS_PEOPLE.filter((v) => !here.some((p) => p.id === v.id)) : []),
    [obsView, here]
  )
  /** Opens a Voids Plans person: switches to Voids Plans, selects the person, and opens their full Profile Home card. */
  const openVoidsPerson = (v: (typeof VOIDS_PEOPLE)[number]): void => { void (async () => { await openProfileHomeCardOnly(v.slug); await usePeople.getState().reload(); await setActive(v.id) })() }
  return (
    <Dropdown testId="people-btn" ariaLabel="Place and Identities selector" title="Place (L7) and Identities (L8)" infoLevel={7} active icon={shown?.icon ?? placeIcon} label={shown?.short ?? placeName}
      after={creating ? <CreateAccount onClose={() => setCreating(false)} /> : null}>
      {(close) => (
        <>
          <DropdownItem
            radio={false}
            selected={specialKind === 'place' && specialPlace === placeId}
            testId="people-place-card-open"
            onSelect={() => {
              void window.api?.profiles?.setEmbedVisible?.(false)
              void window.api?.profiles?.clearCardSlackEmbed?.()
              useSpecialCardUi.getState().openPlaceCard(placeId, 'overview')
              close()
            }}
          >
            {placeLabel}
          </DropdownItem>
          <div className="cosmic-navbar-dropdown-header">Identities (L8)</div>
          {visiblePeople.map((p) => (
            <DropdownItem key={p.id} selected={p.id === active?.id} onSelect={() => { useCosmosInfo.getState().close(); void setActive(p.id); close() }}>👤 {p.name}{p.country ? ` ${flagOf(p.country)}` : ''}</DropdownItem>
          ))}
          {others.length ? <div className="cosmic-navbar-dropdown-header" data-testid="people-voids-header">Voids Plans</div> : null}
          {others.map((v) => <DropdownItem key={v.id} testId={`people-voids-${v.slug}`} onSelect={() => { close(); openVoidsPerson(v) }}>🪐 {v.name}</DropdownItem>)}
          <div className="cosmic-navbar-dropdown-footer">
            <button type="button" role="menuitem" data-testid="people-create" className="cosmic-navbar-dropdown-item cosmic-navbar-add-card" onClick={() => { close(); setCreating(true) }}><span>➕ Create Identity</span></button>
          </div>
        </>
      )}
    </Dropdown>
  )
}
