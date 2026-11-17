import { SettingsCategory } from './parts'
// State and derived values of DashboardSettingsHubView. The blocks only draw.
import { useState, useMemo, useEffect } from 'react'
import type { DashboardRuleSetting } from '../../../../../shared/dashboard-contract'
import { DashboardSettingsHubViewProps } from './parts'
import type { AppId } from '../../../../../shared/types'

export function useDashboardSettingsHubView(props: DashboardSettingsHubViewProps) {
  const {
  open = true,
  onClose,
  projects,
  activeProject,
  onToggleCardVisibility,
  onUpdateProjectRules,
  onResetProjectRules
} = props
  const [activeCategory, setActiveCategory] = useState<SettingsCategory>('cards')

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const currentProject = useMemo(() => {
    return activeProject || projects[0] || null
  }, [activeProject, projects])


  const isCurrentHidden = Boolean(currentProject?.dashboardRules?.hideFromDashboard)

  const handleToggleCurrentVisibility = (): void => {
    if (!currentProject) return
    const nextHidden = !isCurrentHidden
    onToggleCardVisibility?.(currentProject.id, nextHidden)
  }

  const handleUpdatePlatformRule = (
    platform: AppId,
    setting: DashboardRuleSetting
  ): void => {
    if (!currentProject) return
    const currentRules = currentProject.dashboardRules || {}
    const nextPlatforms = { ...(currentRules.platforms || {}), [platform]: setting }
    onUpdateProjectRules?.(currentProject.id, {
      ...currentRules,
      platforms: nextPlatforms
    })
  }

  const handleUpdateComponentCardRule = (
    cardKey: 'agentControl' | 'activityFeed' | 'attention' | 'decisionVault' | 'clientAsk',
    setting: DashboardRuleSetting
  ): void => {
    if (!currentProject) return
    const currentRules = currentProject.dashboardRules || {}
    const nextCards = { ...(currentRules.cards || {}), [cardKey]: setting }
    onUpdateProjectRules?.(currentProject.id, {
      ...currentRules,
      cards: nextCards
    })
  }

  const navCategories = [
    { id: 'cards' as const, label: 'Dashboard Cards', sub: 'Metrics, Alerts, Vault', count: '4 Cards', icon: '📁' },
    { id: 'chats' as const, label: 'Chats & Streams', sub: 'Slack, Teams, WhatsApp', count: '3 Feeds', icon: '💬' },
    { id: 'agents' as const, label: 'Copilots & Agents', sub: 'Cockpit, Digest, Drafts', count: '3 Agents', icon: '🤖' },
    { id: 'rules' as const, label: 'General Rules', sub: 'Card Visibility & Sync', count: 'Global', icon: '⚙️' }
  ]

  return { open, onClose, projects, activeProject, onToggleCardVisibility, onUpdateProjectRules, onResetProjectRules, activeCategory, setActiveCategory, currentProject, isCurrentHidden, handleToggleCurrentVisibility, handleUpdatePlatformRule, handleUpdateComponentCardRule, navCategories }
}

export type DashboardSettingsHubViewCtx = ReturnType<typeof useDashboardSettingsHubView>
