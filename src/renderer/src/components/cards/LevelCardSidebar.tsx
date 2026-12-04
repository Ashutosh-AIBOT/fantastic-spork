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
  /** Shown in the pinned footer under the Toolbox (always the last dropdown), not in the scrolling list. */
  pinned?: boolean
  items: SidebarRowItem[]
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
      { id: 'card-mcp', icon: '🔌', label: 'MCP & access', active: activeTab === 'card-mcp', testId: 'smart-ai-row-mcp', onClick: () => setTab('card-mcp') },
      { id: 'card-cua-hub', icon: '🖥️', label: 'Computer Use Hub', active: activeTab === 'card-cua-hub', testId: 'smart-ai-row-cua-hub', onClick: () => setTab('card-cua-hub') },
      { id: 'card-xomni-stats', icon: '📊', label: 'Xomni stats', active: activeTab === 'card-xomni-stats', testId: 'smart-ai-row-stats', onClick: () => setTab('card-xomni-stats') },
      { id: 'card-agent-lane', icon: '🧬', label: 'Code lane', active: activeTab === 'card-agent-lane', testId: 'smart-ai-row-lane', onClick: () => setTab('card-agent-lane') }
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
    <div data-testid={testId} className="side-shell">
      <div className="side-stack side-scroll">
      <input
        aria-label="Search this card"
        data-testid={`${testId}-search`}
        placeholder="Search this card…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') shown[0]?.items[0]?.onClick(); if (e.key === 'Escape') setQuery('') }}
        className="side-search"
      />
      {query.trim() && shown.length === 0 ? <span className="side-search-empty">Nothing in this card matches.</span> : null}
      {shown.filter((g) => !g.pinned).map((g) => renderGroup(g))}
      </div>
      <ToolboxDropdown cardKey={memoryId ?? currentId} />
      {shown.filter((g) => g.pinned).map((g) => <div key={g.id} className="toolbox-footer">{renderGroup(g)}</div>)}
    </div>
  )

  function renderGroup(g: SidebarGroup): React.JSX.Element {
        const isOpen = Boolean(query.trim()) || !collapsed[g.id]
        return (
          <div key={g.id} className="side-group-block">
            <button
              type="button"
              data-testid={`level-group-${g.id}`}
              onClick={() => toggle(g.id)}
              aria-expanded={isOpen}
              className="side-group"
            >
              <span>{g.title}</span>
              <span aria-hidden className="side-chevron">{isOpen ? '▾' : '▸'}</span>
            </button>
            {isOpen ? (
              <div className="side-items">
                {g.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={item.testId}
                    aria-current={item.active ? 'page' : undefined}
                    className={`side-row${item.active ? ' is-active' : ''}`}
                    onClick={item.onClick}
                  >
                    <span className="side-item-icon" aria-hidden>{item.icon}</span>
                    <span className="side-item-label">
                      {item.label}
                    </span>
                    {item.badge !== undefined ? (
                      <span data-testid={item.testId ? `${item.testId}-badge` : undefined} className={item.badgeTone === 'alert' ? 'side-danger-pill' : 'side-count-pill'}>{item.badge}</span>
                    ) : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        )
  }
}
