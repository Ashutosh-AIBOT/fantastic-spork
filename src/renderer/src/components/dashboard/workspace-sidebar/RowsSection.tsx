import type React from 'react'

import { Row, rowCount } from './parts'
import type { SidebarData } from './use-workspace-sidebar-data'
import type { NavSection } from '../workspace-nav'

export function RowsSection({ d, section }: { d: SidebarData; section: NavSection }): React.JSX.Element {
  const { view, onSelect, rowActive } = d
  return (
    <>
      {
          section.rows.map((row) => (
            <Row
              key={row.id}
              icon={row.icon}
              label={row.label}
              title={row.desc}
              active={rowActive(row)}
              count={rowCount(view, row.id)}
              onClick={() => onSelect(row.id)}
            />
          ))
      }
    </>
  )
}
