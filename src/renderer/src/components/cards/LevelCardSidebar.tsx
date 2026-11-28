import { ToolboxDropdown } from '../toolbox'
import React, { useState } from 'react'
import { useCurrentCard } from '../../lib/activity/use-card-activity'
import { matchesQuery, useCollapsedGroups } from '../../lib/cards/sidebar-memory'

export interface SidebarRowItem {
  id: string
  /** An emoji, or an app logo (L12 website/app rows). */
  icon: React.ReactNode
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
  height: 30,
  background: 'var(--surface-2)',
  border: '1px solid var(--border)',
  borderRadius: 6,
  color: 'var(--text-muted)',
  letterSpacing: '.12em',
  textTransform: 'uppercase',
  padding: '0 8px',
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
  groups,
  memoryId
}: {
  testId: string
  groups: SidebarGroup[]
  /** Whose folded groups to remember (default: the card on screen); an L12 tree passes each project's own id. */
  memoryId?: string
}): React.JSX.Element {
  const currentId = useCurrentCard((st) => st.ctx.cardId)
  const [collapsed, toggle] = useCollapsedGroups(memoryId ?? currentId)
  const [query, setQuery] = useState('')
  // Search this card: only matching rows, every group open while searching; Enter opens the first match.
  const shown = query.trim() ? groups.map((g) => ({ ...g, items: g.items.filter((i) => matchesQuery(i.label, query)) })).filter((g) => g.items.length > 0) : groups

  return (
    <div data-testid={testId} style={{ display: 'grid', gap: 6, padding: '8px 10px' }}>
      <input
        aria-label="Search this card"
        data-testid={`${testId}-search`}
        placeholder="Search this card…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') shown[0]?.items[0]?.onClick(); if (e.key === 'Escape') setQuery('') }}
        style={{ width: '100%', boxSizing: 'border-box', padding: '5px 8px', fontSize: 12, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--field)', color: 'var(--text)' }}
      />
      {query.trim() && shown.length === 0 ? <span style={{ fontSize: 12, color: 'var(--text-muted)', padding: '2px 4px' }}>Nothing in this card matches.</span> : null}
      {shown.map((g) => {
        const isOpen = Boolean(query.trim()) || !collapsed[g.id]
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
                      <span data-testid={item.testId ? `${item.testId}-badge` : undefined} style={item.badgeTone === 'alert' ? { fontSize: 10, fontWeight: 700, minWidth: 16, textAlign: 'center', padding: '1px 5px', borderRadius: 99, background: 'color-mix(in srgb, var(--danger) 16%, transparent)', color: 'var(--danger)' } : { fontSize: 10, opacity: 0.7 }}>{item.badge}</span>
                    ) : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        )
      })}
      <ToolboxDropdown cardKey={memoryId ?? currentId} />
    </div>
  )
}
