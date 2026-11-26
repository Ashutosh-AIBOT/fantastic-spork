import React, { useState } from 'react'

export interface SidebarRowItem {
  id: string
  icon: string
  label: string
  badge?: string | number
  /** `alert` = a red count that needs the person (Permissions); default is a quiet count. */
  badgeTone?: 'alert'
  active?: boolean
  testId?: string
  onClick: () => void
}

export interface SidebarGroup {
  id: string
  title: string
  items: SidebarRowItem[]
}

const groupBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  width: '100%',
  background: 'rgba(255,255,255,0.03)',
  border: '1px solid rgba(255,255,255,0.06)',
  borderRadius: 6,
  color: '#94a3b8',
  letterSpacing: '.12em',
  textTransform: 'uppercase',
  padding: '5px 8px',
  fontSize: 10,
  fontWeight: 700,
  cursor: 'pointer',
  textAlign: 'left'
}

export const SMART_AI_AGENTS: ReadonlyArray<{ id: 'xomni' | 'hermes' | 'paperclip' | 'openclaw'; icon: string; label: string }> = [
  { id: 'xomni', icon: '🪐', label: 'Xomni' },
  { id: 'hermes', icon: '🪽', label: 'Hermes' },
  { id: 'paperclip', icon: '📎', label: 'Paperclip' },
  { id: 'openclaw', icon: '🦞', label: 'OpenClaw' }
]

/** Builds the standard SMART AI group (Xomni, Hermes, Paperclip, OpenClaw) for any L1–L10 card. */
export function buildSmartAiGroup(
  activeTab: string,
  setTab: (tab: string) => void,
  xomniLabel = 'Xomni'
): SidebarGroup {
  return {
    id: 'smart-ai',
    title: 'Smart AI',
    items: [
      ...SMART_AI_AGENTS.map((a) => ({
        id: a.id,
        icon: a.icon,
        label: a.id === 'xomni' ? xomniLabel : a.label,
        active: activeTab === a.id,
        testId: `smart-ai-row-${a.id}`,
        onClick: () => setTab(a.id)
      })),
      // P14/P15: which agents can reach this card over MCP, and how to connect one.
      { id: 'card-mcp', icon: '🔌', label: 'MCP & access', active: activeTab === 'card-mcp', testId: 'smart-ai-row-mcp', onClick: () => setTab('card-mcp') }
    ]
  }
}

/** Shared collapsible sidebar for L1–L10 cards (START, SMART AI, and level-specific Children groups). */
export function LevelCardSidebar({
  testId,
  groups
}: {
  testId: string
  groups: SidebarGroup[]
}): React.JSX.Element {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const toggle = (id: string): void => setCollapsed((p) => ({ ...p, [id]: !p[id] }))

  return (
    <div data-testid={testId} style={{ display: 'grid', gap: 6, padding: '8px 10px' }}>
      {groups.map((g) => {
        const isOpen = !collapsed[g.id]
        return (
          <div key={g.id} style={{ display: 'grid', gap: 2 }}>
            <button
              type="button"
              data-testid={`level-group-${g.id}`}
              onClick={() => toggle(g.id)}
              aria-expanded={isOpen}
              style={groupBtnStyle}
            >
              <span>{g.title}</span>
              <span aria-hidden>{isOpen ? '▾' : '▸'}</span>
            </button>
            {isOpen ? (
              <div style={{ display: 'grid', gap: 1 }}>
                {g.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={item.testId}
                    className={`basic-project-tab-btn${item.active ? ' is-active' : ''}`}
                    onClick={item.onClick}
                  >
                    <span style={{ fontSize: 13 }} aria-hidden>{item.icon}</span>
                    <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.label}
                    </span>
                    {item.badge !== undefined ? (
                      <span data-testid={item.testId ? `${item.testId}-badge` : undefined} style={item.badgeTone === 'alert' ? { fontSize: 10, fontWeight: 700, minWidth: 16, textAlign: 'center', padding: '1px 5px', borderRadius: 99, background: 'rgba(239,68,68,.22)', color: '#fca5a5' } : { fontSize: 10, opacity: 0.7 }}>{item.badge}</span>
                    ) : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
