import React, { useMemo, useState } from 'react'
import { flagOf } from '../../../../../shared/countries'
import { useCosmos } from '../../../lib/cosmos'
import { usePeople, usePersonOn } from '../../../lib/people'
import { hasInfo } from '../../../../../shared/cosmos-info'
import { useCosmosInfo } from '../../../lib/cosmos-info'
import { VOIDS_PEOPLE } from '../../../../../voidsplan'
import { profileHomeCardId } from '../../../../../shared/profile-home'
import { useOpenCard } from '../../../lib/open-card'
import { switchTo } from '../../../lib/switch'
import { Dropdown, DropdownItem } from '../../dropdown'
import { CreateAccount } from './CreateAccount'
import { InfoSection, useInfoShown } from './InfoSection'

/** The People dropdown after Planet People: the people living on the chosen planet (tick = the active one) and Create account. Its label is the active person's name, never a made-up one. */
export function PeopleButton({ info }: { info?: string }): React.JSX.Element {
  const shown = useInfoShown(info ?? null)
  const planet = useCosmos((s) => s.path.planet)
  const everyone = usePeople((s) => s.people)
  const here = useMemo(() => everyone.filter((p) => p.planetId === planet), [everyone, planet])
  const setActive = usePeople((s) => s.setActive)
  const active = usePersonOn(planet)
  const [creating, setCreating] = useState(false)
  const others = useMemo(() => VOIDS_PEOPLE.filter((v) => !here.some((p) => p.id === v.id)), [here]) // the hand-written people of Voids Plans, shown by name wherever you are
  /** Opens a Voids Plans person: the world switches to Voids Plans, that person is chosen and their Smart AI card opens. */
  const openVoidsPerson = (v: (typeof VOIDS_PEOPLE)[number]): void => { void (async () => { await switchTo({ view: 'voidplans' }); await usePeople.getState().reload(); await setActive(v.id); useOpenCard.getState().open(profileHomeCardId(v.slug)) })() }
  return (
    <Dropdown testId="people-btn" ariaLabel="People selector" title="People: the accounts living on this planet" infoLevel={6} icon={shown?.icon ?? '👤'} label={shown?.short ?? active?.name ?? 'Create account'}
      after={creating ? <CreateAccount onClose={() => setCreating(false)} /> : null}>
      {(close) => (
        <>
          {info && hasInfo(info) ? <InfoSection scope={info} level={6} close={close} /> : null}
          <div className="cosmic-navbar-dropdown-header">People</div>
          {here.map((p) => (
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
