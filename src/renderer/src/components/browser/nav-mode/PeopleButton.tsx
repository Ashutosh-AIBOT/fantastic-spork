import React, { useMemo, useState } from 'react'
import { flagOf } from '../../../../../shared/countries'
import { useCosmos, useObservatory } from '../../../lib/cosmos'
import { usePeople, usePersonOn } from '../../../lib/people'
import { useCosmosInfo } from '../../../lib/cosmos-info'
import { VOIDS_PEOPLE } from '../../../../../voidsplan'
import { profileHomeCardId } from '../../../../../shared/profile-home'
import { useOpenCard } from '../../../lib/open-card'
import { useSpecialCardUi } from '../../../lib/special-card-ui'
import { switchTo } from '../../../lib/switch'
import { Dropdown, DropdownItem } from '../../dropdown'
import { CreateAccount } from './CreateAccount'
import { useInfoShown } from './InfoSection'

/** The People dropdown after Planet People: active Place Card at top, then people living on the chosen planet and Create account. */
export function PeopleButton({ info }: { info?: string }): React.JSX.Element {
  const shown = useInfoShown(info ?? null)
  const planet = useCosmos((s) => s.path.planet)
  const obsView = useObservatory((s) => s.view)
  const placeId = obsView === 'voidplans' ? 'voidplans' : 'people'
  const placeLabel = placeId === 'voidplans' ? '◉ Voids Plans Card' : '👥 Earthly Being Card'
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
  /** Opens a Voids Plans person: the world switches to Voids Plans, that person is chosen and their Smart AI card opens. */
  const openVoidsPerson = (v: (typeof VOIDS_PEOPLE)[number]): void => { void (async () => { await switchTo({ view: 'voidplans' }); await usePeople.getState().reload(); await setActive(v.id); useOpenCard.getState().open(profileHomeCardId(v.slug)) })() }
  return (
    <Dropdown testId="people-btn" ariaLabel="People selector" title="People: the accounts living on this planet" infoLevel={6} icon={shown?.icon ?? '👤'} label={shown?.short ?? active?.name ?? 'Create account'}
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
          <div className="cosmic-navbar-dropdown-header">People</div>
          {visiblePeople.map((p) => (
            <DropdownItem key={p.id} selected={p.id === active?.id} onSelect={() => { useCosmosInfo.getState().close(); void setActive(p.id); close() }}>👤 {p.name}{p.country ? ` ${flagOf(p.country)}` : ''}</DropdownItem>
          ))}
          {others.length ? <div className="cosmic-navbar-dropdown-header" data-testid="people-voids-header">Voids Plans</div> : null}
          {others.map((v) => <DropdownItem key={v.id} testId={`people-voids-${v.slug}`} onSelect={() => { close(); openVoidsPerson(v) }}>🪐 {v.name}</DropdownItem>)}
          <button type="button" role="menuitem" data-testid="people-create" className="cosmic-navbar-dropdown-item" onClick={() => { close(); setCreating(true) }}><span>➕ Create account</span></button>
        </>
      )}
    </Dropdown>
  )
}
