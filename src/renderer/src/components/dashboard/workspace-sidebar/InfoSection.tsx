import type React from 'react'
import NavIcon from '../nav-icons'
import { INFO_GROUPS } from '../workspace-nav'

import { Row, Chevron, rowCount } from './parts'
import type { SidebarData } from './use-workspace-sidebar-data'
import type { NavSection } from '../workspace-nav'

export function InfoSection({ d, section }: { d: SidebarData; section: NavSection }): React.JSX.Element {
  const { view, nav, onSelect, onToggleInfoGroup, rowActive } = d
  return (
    <>
      {
          INFO_GROUPS.map((group) => {
            const groupOpen = nav.openInfoGroups.includes(group.key)
            const groupRows = section.rows.filter((row) => row.group === group.key)
            const groupHolding = !groupOpen && groupRows.some((row) => rowActive(row))
            return (
              <div key={group.key} className="ws-nav-group">
                <button
                  type="button"
                  className={`ws-nav-groupbtn${groupOpen ? ' is-open' : ''}${
                    groupHolding ? ' is-holding' : ''
                  }`}
                  aria-expanded={groupOpen}
                  onClick={() => onToggleInfoGroup(group.key)}
                >
                  <span className="ws-nav-icon">
                    <NavIcon name={group.icon} />
                  </span>
                  <span className="ws-nav-label">{group.label}</span>
                  <Chevron open={groupOpen} />
                </button>
                {groupOpen &&
                  groupRows.map((row) => (
                    <Row
                      key={row.id}
                      leaf
                      label={row.label}
                      count={rowCount(view, row.id)}
                      active={rowActive(row)}
                      onClick={() => onSelect(row.id)}
                    />
                  ))}
              </div>
            )
          })
      }
    </>
  )
}
