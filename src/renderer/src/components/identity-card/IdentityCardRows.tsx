import React from 'react'
import { useActiveCompanyId } from '../../lib/active-company'
import { useCompaniesList } from '../../lib/card-data'
import { openProfileHome } from '../../lib/profile-home-open'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { switchTo } from '../../lib/switch'
import { buildSmartAiGroup, LevelCardSidebar, type SidebarGroup } from '../cards/LevelCardSidebar'
import { previewChild, usePendingInScope, withCommonRows } from '../smart-ai'

/** Sidebar rows for L8 Identity Card: START (Dashboard, About, Home), full SMART AI, and Workspaces & Companies. */
export function IdentityCardRows(): React.JSX.Element {
  const activeTab = useSpecialCardUi((s) => s.activeTab)
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const pending = usePendingInScope()
  const openWorkspaceCard = useSpecialCardUi((s) => s.openWorkspaceCard)
  const closeSpecial = useSpecialCardUi((s) => s.closeSpecialCard)
  const { workspaces, userCompanies } = useCompaniesList()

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
          testId: 'identity-row-overview',
          onClick: () => setTab('overview')
        },
        {
          id: 'about',
          icon: '🪪',
          label: 'About',
          active: activeTab === 'about',
          testId: 'identity-row-about',
          onClick: () => setTab('about')
        },
        {
          id: 'home',
          icon: '🏡',
          label: 'Home',
          testId: 'identity-row-home',
          onClick: () => {
            closeSpecial()
            void openProfileHome()
          }
        }
      ]
    },
    buildSmartAiGroup(activeTab, setTab),
    {
      id: 'our-scope',
      title: `Our Scope · Workspaces (${workspaces.length})`,
      items: [
        {
          id: 'workspaces',
          icon: '🏢',
          label: 'All Workspaces',
          active: activeTab === 'workspaces',
          testId: 'identity-row-workspaces',
          onClick: () => setTab('workspaces')
        },
        ...workspaces.map((ws) => ({
          id: `ws:${ws.id}`,
          icon: '🏢',
          label: ws.name,
          testId: `identity-ws-${ws.id}`,
          onClick: previewChild(setTab, {
            cardId: `L9:${ws.id}`, level: 'L9', name: ws.name, icon: '🏢', subtitle: 'workspace',
            open: () => { void (async () => { await switchTo({ mode: 'company' }); useActiveCompanyId.setState({ id: ws.id }); openWorkspaceCard('overview') })() }
          })
        }))
      ]
    },
    {
      id: 'companies',
      title: `Companies (${userCompanies.length})`,
      items: [
        {
          id: 'companies',
          icon: '🏛️',
          label: 'User Companies',
          testId: 'identity-row-companies',
          onClick: () => {
            closeSpecial()
            void switchTo({ mode: 'companies' })
          }
        },
        ...userCompanies.map((co) => ({
          id: `co:${co.id}`,
          icon: '🏛️',
          label: co.name,
          testId: `identity-co-${co.id}`,
          onClick: previewChild(setTab, {
            cardId: `L9:${co.id}`, level: 'L9', name: co.name, icon: '🏛️', subtitle: 'company',
            open: () => { void (async () => { await switchTo({ mode: 'companies' }); useActiveCompanyId.setState({ id: co.id }); openWorkspaceCard('overview') })() }
          })
        }))
      ]
    }
  ]

  return <LevelCardSidebar testId="identity-card-rows" groups={withCommonRows(groups, activeTab, setTab, pending, 'identity')} />
}
