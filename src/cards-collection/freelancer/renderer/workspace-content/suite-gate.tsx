import React from 'react'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import { isPowerOn } from '../../../../shared/powers'
import { suiteRegistry } from '../../../../shared/suites'
import { SuiteLocked } from '../../../../renderer/src/components/SuiteLocked'
import { useSettingsIntent } from '../../../../renderer/src/lib/settings-intent'
import { isChannelId, isSocialChatId, socialSourceIdOf, type WorkspaceNavState } from '../workspace-nav'

const CHAT_SUITES = ['slack', 'teams', 'whatsapp'] as const

/** The full-control suite a centre selection belongs to, or null when it is not a suite surface (live pages, website tabs, info rows, settings). */
export function suiteOfSelection(nav: WorkspaceNavState, project: DashboardProject): string | null {
  const sel = nav.selection
  // The tab itself (the live page) stays open; the suite's own data views (channels read through the suite) need its power.
  if (nav.openGroup === 'slack') return sel && isChannelId(sel) ? 'slack' : null
  if (nav.openGroup === 'xomni' && sel && isSocialChatId(sel)) {
    const id = socialSourceIdOf(sel)
    const source = (project.sources ?? []).find((s) => s.id === id)
    const platform = (source?.platform || CHAT_SUITES.find((p) => id.toLowerCase().includes(p)) || 'slack').toLowerCase()
    return CHAT_SUITES.find((p) => p === platform) ?? 'slack'
  }
  return null
}

/** What replaces a suite's screens while the card has not added its power: the facts, and Add Power. */
export function LockedSuiteBody({ project, suiteId, onOpenSettings }: { project: DashboardProject; suiteId: string; onOpenSettings: () => void }): React.JSX.Element {
  const name = suiteRegistry.get(suiteId)?.name ?? suiteId
  const sources = (project.sources ?? []).filter((s) => (s.platform || 'slack').toLowerCase() === suiteId)
  return (
    <div className="ws-agent" data-testid="locked-suite-body" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 560 }}>
      <div>
        <div style={{ fontSize: 15, fontWeight: 650 }}>{name}</div>
        <div style={{ fontSize: 12, color: '#94a3b8' }}>Card: {project.name}{sources.length ? ` · ${sources.map((s) => s.workspaceName).join(', ')}` : ''}</div>
      </div>
      <SuiteLocked suiteName={name} onAddPower={() => { useSettingsIntent.getState().request('powers'); onOpenSettings() }} />
    </div>
  )
}

export const isSuiteOn = (project: DashboardProject, suiteId: string): boolean => isPowerOn(project.powers, suiteId)
