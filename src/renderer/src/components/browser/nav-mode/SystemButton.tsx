import React from 'react'
import { SYSTEM_USERS } from '../../../../../shared/system'
import { chooseSystemUser, useWorld } from '../../../lib/world'
import { Dropdown, DropdownItem } from '../../dropdown'

/** The WorldEScrapers dropdown (where People is for your own accounts): the users the system made itself, Domains-Lord and World Leaders. Nobody can add, rename or remove them; there is no Create account here. */
export function SystemButton(): React.JSX.Element {
  const chosen = useWorld((s) => s.user)
  const user = SYSTEM_USERS.find((u) => u.id === chosen) ?? SYSTEM_USERS.find((u) => u.id === 'domains-lord')!
  return (
    <Dropdown testId="system-btn" ariaLabel="WorldEScrapers selector" title="WorldEScrapers: the users the system made" infoLevel={6} icon={user.icon} label={user.name}>
      {(close) => (
        <>
          <div className="cosmic-navbar-dropdown-header">WorldEScrapers</div>
          {SYSTEM_USERS.map((u) => (
            <DropdownItem key={u.id} selected={u.id === chosen} disabled={!u.ready} testId={`system-user-${u.id}`} onSelect={() => { void chooseSystemUser(u.id); close() }}>{u.icon} {u.name}{u.ready ? '' : ' · coming soon'}</DropdownItem>
          ))}
        </>
      )}
    </Dropdown>
  )
}
