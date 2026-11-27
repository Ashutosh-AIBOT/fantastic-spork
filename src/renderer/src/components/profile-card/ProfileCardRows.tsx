import React from 'react'
import { cardLabel } from '../../../../shared/card-label'
import { isProfileHomeCard, isProfileHomeId } from '../../../../shared/profile-home'
import { useProfileStore } from '../../hooks/useProfiles'
import { useActiveUserCards } from '../../lib/card-data'
import { openProfileHomeForProfile, profileHomeOf } from '../../lib/profile-home-open'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { selectProjectFromNavbar } from '../../layout/navbar-project'
import { buildSmartAiGroup, LevelCardSidebar, type SidebarGroup } from '../cards/LevelCardSidebar'
import { previewChild, useCardBadges, withCommonRows } from '../smart-ai'

/** Sidebar rows for L10 Profile Card: START (Dashboard, About), full SMART AI, Profile Home (L11), and Project Cards (L12). */
export function ProfileCardRows(): React.JSX.Element {
  const activeTab = useSpecialCardUi((s) => s.activeTab)
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const pending = useCardBadges()
  const closeSpecial = useSpecialCardUi((s) => s.closeSpecialCard)
  const profiles = useProfileStore((s) => s.profiles)
  const activeProfileId = useProfileStore((s) => s.activeProfileId)
  const profile = profiles.find((p) => p.id === activeProfileId) ?? null
  const allCards = useActiveUserCards()
  const profileCards = allCards.filter((c) => !isProfileHomeId(c.id) && !isProfileHomeCard(c) && (!profile || c.profileId === profile.id))

  const groups: SidebarGroup[] = [
    {
      id: 'start',
      title: 'Start',
      items: [
        {
          id: 'dashboard',
          icon: '🧭',
          label: 'Dashboard',
          active: !activeTab || activeTab === 'dashboard' || activeTab === 'overview',
          testId: 'profile-card-row-dashboard',
          onClick: () => setTab('dashboard')
        },
        {
          id: 'about',
          icon: '🪪',
          label: 'About',
          active: activeTab === 'about',
          testId: 'profile-card-row-about',
          onClick: () => setTab('about')
        }
      ]
    },
    buildSmartAiGroup(activeTab, setTab),
    {
      id: 'our-scope',
      title: 'Our Scope · Profile Home (L11)',
      items: [
        {
          id: 'open-profile-home',
          icon: '🏠',
          label: 'Profile Home',
          testId: 'profile-card-row-home',
          onClick: previewChild(setTab, {
            cardId: profileHomeOf(profile).cardId, level: 'L11', name: 'Profile Home', icon: '🏠', subtitle: profile?.customName || profile?.displayName,
            open: () => { closeSpecial(); void openProfileHomeForProfile(profile) }
          })
        }
      ]
    },
    {
      id: 'project-cards',
      title: `Project Cards (${profileCards.length})`,
      items: profileCards.map((c) => ({
        id: c.id,
        icon: '📁',
        label: cardLabel(c) || c.name,
        testId: `profile-card-project-${c.id}`,
        onClick: previewChild(setTab, {
          cardId: c.id, level: 'L12', name: cardLabel(c) || c.name, icon: '📁', subtitle: 'project card',
          open: () => { closeSpecial(); selectProjectFromNavbar(c.id, c.profileId) }
        })
      }))
    }
  ]

  return <LevelCardSidebar testId="profile-card-rows" groups={withCommonRows(groups, activeTab, setTab, pending, 'profile')} />
}
