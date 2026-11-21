import React from 'react'
import { SYSTEM_USERS } from '../../../../../shared/system'
import { Dropdown, DropdownItem } from '../../dropdown'

/** The WorldEScrapers dropdown (where People is for your own accounts): the users the system made itself. Nobody can add, rename or remove them; there is no Create account here. */
export function SystemButton(): React.JSX.Element {
  const user = SYSTEM_USERS[0]
  return (
    <Dropdown testId="system-btn" ariaLabel="WorldEScrapers selector" title="WorldEScrapers: the users the system made" infoLevel={6} icon={user.icon} label={user.name}>
      {(close) => (
        <>
          <div className="cosmic-navbar-dropdown-header">WorldEScrapers</div>
          {SYSTEM_USERS.map((u) => (
            <DropdownItem key={u.id} radio={false} disabled={!u.ready} testId={`system-user-${u.id}`} onSelect={close}>{u.icon} {u.name}{u.ready ? '' : ' · coming soon'}</DropdownItem>
          ))}
        </>
      )}
    </Dropdown>
  )
}
