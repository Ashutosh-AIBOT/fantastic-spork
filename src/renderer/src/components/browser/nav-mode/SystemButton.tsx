import React from 'react'
import { BASE_CARD_LEVELS } from '../../../../../shared/card-levels'
import { SYSTEM_USERS } from '../../../../../shared/system'
import { useSpecialCardUi } from '../../../lib/special-card-ui'
import { chooseSystemUser, useWorld } from '../../../lib/world'
import { useNavChain } from '../../../lib/nav-chain'
import { Dropdown, DropdownCardHeader, DropdownItem, DropdownSection } from '../../dropdown'

/** The WorldEScrapers dropdown (where People is for your own accounts): WorldEScrapers Card at top, then system users. */
export function SystemButton(): React.JSX.Element {
  const chosen = useWorld((s) => s.user)
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const specialPlace = useSpecialCardUi((s) => s.placeId)
  return (
    <Dropdown testId="system-btn" ariaLabel="WorldEScrapers selector" title="WorldEScrapers (L7) and Identities (L8)" infoLevel={7} active icon="🛰️" label="WorldEScrapers">
      {(close) => (
        <>
          <DropdownCardHeader
            testId="system-place-card-open" selected={specialKind === 'place' && specialPlace === 'system'} level="L7" icon={'🛰️'} name={'WorldEScrapers'} type="Place card" accent={BASE_CARD_LEVELS.L7.accent}
            onOpen={() => {
              void window.api?.profiles?.setEmbedVisible?.(false)
              void window.api?.profiles?.clearCardSlackEmbed?.()
              useSpecialCardUi.getState().openPlaceCard('system', 'overview')
              close()
            }}
          />
          <DropdownSection title="Identities" count={SYSTEM_USERS.length} />
          {SYSTEM_USERS.map((u) => (
            <DropdownItem key={u.id} selected={u.id === chosen} disabled={!u.ready} testId={`system-user-${u.id}`} onSelect={() => { useNavChain.getState().reach('identity'); void chooseSystemUser(u.id); close() }}>{u.icon} {u.name}{u.ready ? '' : ' · coming soon'}</DropdownItem>
          ))}
        </>
      )}
    </Dropdown>
  )
}
