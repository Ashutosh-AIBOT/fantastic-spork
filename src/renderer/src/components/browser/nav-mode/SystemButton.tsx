import React from 'react'
import { SYSTEM_USERS } from '../../../../../shared/system'
import { useSpecialCardUi } from '../../../lib/special-card-ui'
import { chooseSystemUser, useWorld } from '../../../lib/world'
import { Dropdown, DropdownItem } from '../../dropdown'

/** The WorldEScrapers dropdown (where People is for your own accounts): WorldEScrapers Card at top, then system users. */
export function SystemButton(): React.JSX.Element {
  const chosen = useWorld((s) => s.user)
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const specialPlace = useSpecialCardUi((s) => s.placeId)
  const user = SYSTEM_USERS.find((u) => u.id === chosen) ?? SYSTEM_USERS.find((u) => u.id === 'domains-lord')!
  return (
    <Dropdown testId="system-btn" ariaLabel="WorldEScrapers selector" title="WorldEScrapers: the users the system made" infoLevel={6} icon={user.icon} label={user.name}>
      {(close) => (
        <>
          <DropdownItem
            radio={false}
            selected={specialKind === 'place' && specialPlace === 'system'}
            testId="system-place-card-open"
            onSelect={() => {
              void window.api?.profiles?.setEmbedVisible?.(false)
              void window.api?.profiles?.clearCardSlackEmbed?.()
              useSpecialCardUi.getState().openPlaceCard('system', 'overview')
              close()
            }}
          >
            🛰️ WorldEScrapers Card
          </DropdownItem>
          <div className="cosmic-navbar-dropdown-header">WorldEScrapers</div>
          {SYSTEM_USERS.map((u) => (
            <DropdownItem key={u.id} selected={u.id === chosen} disabled={!u.ready} testId={`system-user-${u.id}`} onSelect={() => { void chooseSystemUser(u.id); close() }}>{u.icon} {u.name}{u.ready ? '' : ' · coming soon'}</DropdownItem>
          ))}
        </>
      )}
    </Dropdown>
  )
}
