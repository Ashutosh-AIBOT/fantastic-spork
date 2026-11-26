import React, { useMemo } from 'react'
import { cardLabel } from '../../../../shared/card-label'
import { profileKind } from '../../../../shared/contracts/profiles'
import { useDashboardStore } from '../../hooks/useDashboard'
import { useProfileStore } from '../../hooks/useProfiles'
import { useActiveCompanyId } from '../../lib/active-company'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { selectProjectFromNavbar } from '../../layout/navbar-project'
import { buildSmartAiGroup, LevelCardSidebar, type SidebarGroup } from '../cards/LevelCardSidebar'
import { usePendingInScope, withCommonRows } from '../smart-ai'

const EMPTY_ITEMS: never[] = []

/** Sidebar rows for L9 Workspace Card: START (Dashboard, About), full SMART AI (Xomni = Observer, Hermes, Paperclip, OpenClaw), Profiles, and Cards. */
export function WorkspaceCardRows(): React.JSX.Element {
  const activeTab = useSpecialCardUi((s) => s.activeTab)
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const pending = usePendingInScope()
  const closeSpecial = useSpecialCardUi((s) => s.closeSpecialCard)

  const companyId = useActiveCompanyId((s) => s.id)
  const profiles = useProfileStore((s) => s.profiles)
  const entries = useDashboardStore((s) => s.snapshot?.projects ?? EMPTY_ITEMS)

  const wsProfiles = useMemo(
    () => profiles.filter((p) => profileKind(p) !== 'observer' && (!companyId || p.companyId === companyId)),
    [profiles, companyId]
  )
  const profileIds = useMemo(() => new Set(wsProfiles.map((p) => p.id)), [wsProfiles])
  const wsCards = useMemo(
    () =>
      entries
        .map((e) => e.project)
        .filter(
          (p) =>
            p.workflowStatus !== 'completed' &&
            p.workflowStatus !== 'removed' &&
            p.cardType !== 'smart_ai' &&
            p.cardType !== 'domain_scraper' &&
            ((companyId && p.companyId === companyId) || profileIds.has(p.profileId))
        ),
    [entries, companyId, profileIds]
  )

  const groups: SidebarGroup[] = [
    {
      id: 'start',
      title: 'Start',
      items: [
        {
          id: 'overview',
          icon: '🧭',
          label: 'Dashboard',
          active: !activeTab || activeTab === 'overview' || activeTab === 'dashboard',
          testId: 'ws-row-overview',
          onClick: () => setTab('overview')
        },
        {
          id: 'about',
          icon: '🪪',
          label: 'About',
          active: activeTab === 'about',
          testId: 'ws-row-about',
          onClick: () => setTab('about')
        }
      ]
    },
    buildSmartAiGroup(activeTab, setTab, 'Xomni (Observer)'),
    {
      id: 'our-scope',
      title: `Our Scope · Profiles (${wsProfiles.length})`,
      items: wsProfiles.map((p) => ({
        id: `profile:${p.id}`,
        icon: '🙂',
        label: p.customName || p.displayName,
        active: activeTab === `profile:${p.id}`,
        testId: `ws-profile-${p.id}`,
        onClick: () => setTab(`profile:${p.id}`)
      }))
    },
    {
      id: 'cards',
      title: `Cards (${wsCards.length})`,
      items: wsCards.map((c) => ({
        id: c.id,
        icon: '📁',
        label: cardLabel(c) || c.name,
        testId: `ws-card-${c.id}`,
        onClick: () => {
          closeSpecial()
          selectProjectFromNavbar(c.id, c.profileId)
        }
      }))
    }
  ]

  return <LevelCardSidebar testId="workspace-card-rows" groups={withCommonRows(groups, activeTab, setTab, pending, 'workspace')} />
}
