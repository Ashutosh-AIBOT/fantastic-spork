import React from 'react'
import type { DashboardProject } from '../../../shared/dashboard-contract'
import { resolveRolePolicy } from '../../../shared/card-roles'
import { CardMcpPage, ComputerUseHubPage, FreelancerGoalsPanel } from '../../../renderer/src/components/smart-ai'
import type { CardContext } from '../../../renderer/src/lib/activity/capture'

export type L12PanelTab = 'main' | 'goals' | 'cua' | 'mcp'

/** Top tab strip & panel host surfacing Goals, Computer Use Hub, and Card MCP inside L12 Freelancer ExpandedWorkspace. */
export function FreelancerWorkspaceBar({
  project,
  activeTab,
  onTab,
  rightOpen,
  onToggleRight
}: {
  project: DashboardProject
  activeTab: L12PanelTab
  onTab: (t: L12PanelTab) => void
  rightOpen: boolean
  onToggleRight: () => void
}): React.JSX.Element {
  const canUseCua = resolveRolePolicy({ id: project.id, level: 'L12', cardType: project.cardType ?? 'freelancer' }).canUseComputerUse
  const tabs: Array<{ id: L12PanelTab; label: string }> = [
    { id: 'main', label: 'Workspace' },
    { id: 'goals', label: '🎯 Goals' },
    ...(canUseCua ? [{ id: 'cua' as const, label: '🖥️ Computer Use' }] : []),
    { id: 'mcp', label: '🔌 MCP & Access' }
  ]

  return (
    <div data-testid="l12-workspace-bar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '6px 12px', borderBottom: '1px solid var(--border-subtle)', background: 'rgba(255,255,255,0.02)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            data-testid={`l12-tab-${t.id}`}
            onClick={() => onTab(t.id)}
            style={{
              fontSize: 11.5,
              fontWeight: activeTab === t.id ? 600 : 500,
              padding: '4px 10px',
              borderRadius: 999,
              border: activeTab === t.id ? '1px solid var(--accent)' : '1px solid var(--border-subtle)',
              background: activeTab === t.id ? 'color-mix(in srgb, var(--accent) 16%, transparent)' : 'transparent',
              color: 'var(--text)',
              cursor: 'pointer'
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        data-testid="l12-toggle-right-sidebar"
        onClick={onToggleRight}
        style={{ fontSize: 11, padding: '3px 9px', borderRadius: 999, border: '1px solid var(--border-subtle)', background: rightOpen ? 'rgba(56,189,248,0.14)' : 'transparent', color: 'var(--text)', cursor: 'pointer' }}
      >
        {rightOpen ? 'Hide Controls' : '🎛️ Controls'}
      </button>
    </div>
  )
}

export function FreelancerPanelBody({
  project,
  activeTab
}: {
  project: DashboardProject
  activeTab: Exclude<L12PanelTab, 'main'>
}): React.JSX.Element {
  const ctx: CardContext = {
    cardId: project.id,
    level: 'L12',
    label: project.name || project.teamName || project.id,
    cardType: project.cardType,
    path: []
  }

  return (
    <section className="ws-content" style={{ flex: '1 1 0%', height: '100%', minHeight: 0, width: '100%', overflow: 'auto', padding: 14 }}>
      {activeTab === 'goals' ? (
        <div data-testid="l12-panel-goals">
          <FreelancerGoalsPanel cardId={project.id} />
        </div>
      ) : activeTab === 'cua' ? (
        <div data-testid="l12-panel-cua">
          <ComputerUseHubPage ctx={ctx} />
        </div>
      ) : (
        <div data-testid="l12-panel-mcp">
          <CardMcpPage ctx={ctx} />
        </div>
      )}
    </section>
  )
}
