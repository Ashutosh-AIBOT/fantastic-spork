import React, { useMemo, useState } from 'react'
import { BASE_CARD_LEVELS } from '../../../../../shared/card-levels'
import { flagOf } from '../../../../../shared/countries'
import { useCosmos, useObservatory } from '../../../lib/cosmos'
import { usePeople, usePersonOn } from '../../../lib/people'
import { useCosmosInfo } from '../../../lib/cosmos-info'
import { VOIDS_PEOPLE } from '../../../../../voidsplan'
import { useNavChain } from '../../../lib/nav-chain'
import { openProfileHomeCardOnly } from '../../../lib/profile-home-open'
import { useSpecialCardUi } from '../../../lib/special-card-ui'
import { Dropdown, DropdownCardHeader, DropdownItem, DropdownSection } from '../../dropdown'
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
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const specialPlace = useSpecialCardUi((s) => s.placeId)
  const obsCard = useNavChain((s) => s.observatoryCard)
  const identityPicked = useNavChain((s) => s.depth >= 2)
  const placeCardOpen = specialKind === 'place' && specialPlace === placeId && !obsCard
  /** Picking a person: they become active, D9 shows, and their Identity card opens (not Profile Home). */
  const pickPerson = (id: string): void => {
    useCosmosInfo.getState().close()
    void window.api?.profiles?.setEmbedVisible?.(false)
    useNavChain.getState().reach('identity')
    useSpecialCardUi.getState().openIdentityCard('overview')
    void setActive(id)
  }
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
          <DropdownCardHeader
            testId="people-place-card-open" selected={placeCardOpen} level="L7" icon={placeIcon} name={placeName} type="Place card" accent={BASE_CARD_LEVELS.L7.accent}
            onOpen={() => {
              void window.api?.profiles?.setEmbedVisible?.(false)
              void window.api?.profiles?.clearCardSlackEmbed?.()
              useSpecialCardUi.getState().openPlaceCard(placeId, 'overview')
              useNavChain.getState().setObservatoryCard(false)
              close()
            }}
          />
          <DropdownSection title="Identities" count={visiblePeople.length} />
          {visiblePeople.map((p) => (
            <DropdownItem key={p.id} testId={`people-person-${p.id}`} selected={p.id === active?.id && identityPicked && !placeCardOpen} onSelect={() => { pickPerson(p.id); close() }}>👤 {p.name}{p.country ? ` ${flagOf(p.country)}` : ''}</DropdownItem>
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
