import React from 'react'
import { LevelCardSidebar, SMART_AI_AGENTS, type SidebarGroup, type SidebarRowItem } from '../cards/LevelCardSidebar'
import { useCardBadges, withCommonRows } from '../smart-ai'

/** One website, app or link of a project card: what OUR SCOPE lists (an L12 card has no child cards, it holds these). */
export interface ProjectScopeItem { id: string; icon: React.ReactNode; label: string; tab: string; testId?: string }

/** The tab a SMART AI agent opens on a project card: Xomni is the card's own AI, the others are the card's agent tabs. */
export const projectAgentTab = (id: string): string => (id === 'xomni' ? 'xomni' : `c:preset:${id}`)
const AGENT_TABS = new Set(['hermes', 'paperclip', 'openclaw'])
/** Agent tabs show in SMART AI, so OUR SCOPE leaves them out. */
export const isAgentPreset = (presetId: string): boolean => AGENT_TABS.has(presetId)

/**
 * L12 Project card sidebar, the same as every card (P13/P17): START (Dashboard, About, Permissions, Schedules & checks),
 * SMART AI (Xomni, Hermes, Paperclip, OpenClaw, MCP & access), OUR SCOPE · Websites & apps, Keys & access, Logs last.
 */
export function ProjectCardRows({ projectId, selected, active, onSelect, scope }: {
  projectId: string
  /** This project is the card on screen (only then a row is marked active). */
  selected: boolean
  active: string | null | undefined
  onSelect: (projectId: string, tab: string) => void
  scope: readonly ProjectScopeItem[]
}): React.JSX.Element {
  const badges = useCardBadges()
  const tab = selected ? active ?? 'dashboard' : null
  const setTab = (t: string): void => onSelect(projectId, t)
  const row = (id: string, icon: React.ReactNode, label: string, t: string, isOn = tab === t): SidebarRowItem => ({ id, icon, label, active: isOn, testId: `project-row-${id}`, onClick: () => setTab(t) })

  const groups: SidebarGroup[] = [
    { id: 'start', title: 'Start', items: [row('dashboard', '🧭', 'Dashboard', 'dashboard', tab === 'dashboard' || tab === ''), row('about', '🪪', 'About', 'about')] },
    {
      id: 'smart-ai',
      title: 'Smart AI',
      items: [
        ...SMART_AI_AGENTS.map((a) => row(a.id, a.icon, a.label, projectAgentTab(a.id), a.id === 'xomni' ? tab === 'xomni' || tab === 'ai' : tab === projectAgentTab(a.id))),
        row('mcp', '🔌', 'MCP & access', 'card-mcp'),
        row('cua-hub', '🖥️', 'Computer Use Hub', 'card-cua-hub'),
        row('stats', '📊', 'Xomni stats', 'card-xomni-stats'),
        row('lane', '🧬', 'Code lane', 'card-agent-lane')
      ]
    },
    { id: 'our-scope', title: `Our Scope · Websites & apps (${scope.length})`, items: scope.map((s) => ({ ...row(s.id, s.icon, s.label, s.tab), testId: s.testId ?? `project-scope-${s.id}` })) }
  ]
  return <><LevelCardSidebar testId={`project-card-rows-${projectId}`} memoryId={projectId} groups={withCommonRows(groups, tab, setTab, badges, 'project')} /></>
}
