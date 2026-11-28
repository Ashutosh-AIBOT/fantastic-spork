import React from 'react'
import { isProfileHomeId } from '../../../../shared/profile-home'
import { useCollapsedGroups } from '../../lib/cards/sidebar-memory'
import { COMPUTER_GROUPS, type ComputerRow } from './computer-rows'

/** The Profile Home laptop dropdowns (My Computer, Safety, Maintenance); nothing on any other card. */
export function ProfileComputerDropdowns({
  projectId,
  selected,
  active,
  onSelect
}: {
  projectId: string
  selected: boolean
  active: string | null | undefined
  onSelect: (projectId: string, tab: string) => void
}): React.JSX.Element | null {
  const [collapsed, toggleGroup] = useCollapsedGroups(projectId)
  if (!isProfileHomeId(projectId)) return null

  const open = (item: ComputerRow): void => {
    if (item.embed) {
      void window.api?.profiles?.setEmbedVisible?.(true)
    } else {
      void window.api?.profiles?.setEmbedVisible?.(false)
      void window.api?.profiles?.clearCardSlackEmbed?.()
    }
    onSelect(projectId, item.key)
  }

  return (
    <>
      {COMPUTER_GROUPS.map((g) => {
        const isCollapsed = collapsed[g.slug] ?? Boolean(g.defaultCollapsed)
        const isOpen = !isCollapsed
        return (
          <div key={g.slug} className="side-group-block">
            <button
              type="button"
              className="side-group"
              data-testid={`smart-group-${g.slug}`}
              aria-expanded={isOpen}
              onClick={() => toggleGroup(g.slug, Boolean(g.defaultCollapsed))}
            >
              <span>{g.label}</span>
              <span aria-hidden className="side-chevron">{isOpen ? '▾' : '▸'}</span>
            </button>
            {isOpen ? (
              <div className="side-items">
                {g.items.map((item) => {
                  const isOn = selected && active === item.key
                  return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`smart-row-${item.id}`}
                    aria-current={isOn ? 'page' : undefined}
                    className={`basic-project-tab-btn side-row${isOn ? ' is-active' : ''}`}
                    onClick={() => open(item)}
                  >
                    <span className="side-item-icon" aria-hidden>{item.icon}</span>
                    <span className="side-item-label">{item.title}</span>
                  </button>
                )})}
              </div>
            ) : null}
          </div>
        )
      })}
    </>
  )
}
