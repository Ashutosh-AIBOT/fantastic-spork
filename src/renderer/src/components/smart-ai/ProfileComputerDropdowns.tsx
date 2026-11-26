import React, { useState } from 'react'
import { isProfileHomeId } from '../../../../shared/profile-home'
import { COMPUTER_GROUPS, type ComputerRow } from './computer-rows'

/** The four laptop dropdowns of the Profile Home card (My Computer, Security Center, Cleanup & Sync, Command Center); nothing on any other card. */
export function ProfileComputerDropdowns({
  projectId,
  selected,
  active,
  groupBtnStyle,
  onSelect
}: {
  projectId: string
  selected: boolean
  active: string | null | undefined
  groupBtnStyle: React.CSSProperties
  onSelect: (projectId: string, tab: string) => void
}): React.JSX.Element | null {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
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
        const isOpen = !collapsed[g.slug]
        return (
          <div key={g.slug} style={{ display: 'grid', gap: 2, marginTop: 2 }}>
            <button
              type="button"
              data-testid={`smart-group-${g.slug}`}
              aria-expanded={isOpen}
              onClick={() => setCollapsed((p) => ({ ...p, [g.slug]: !p[g.slug] }))}
              style={groupBtnStyle}
            >
              <span>{g.label}</span>
              <span aria-hidden style={{ fontSize: 10, opacity: 0.8 }}>{isOpen ? '▾' : '▸'}</span>
            </button>
            {isOpen ? (
              <div style={{ display: 'grid', gap: 1, paddingLeft: 2 }}>
                {g.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`smart-row-${item.id}`}
                    className={`basic-project-tab-btn${selected && active === item.key ? ' is-active' : ''}`}
                    onClick={() => open(item)}
                  >
                    <span style={{ fontSize: 13, lineHeight: 1 }} aria-hidden>{item.icon}</span>
                    <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        )
      })}
    </>
  )
}
