import { profileHomeCardId } from '../../../shared/profile-home'
import { openProfileHome } from '../lib/profile-home-open'
import { useDashboardStore } from '../hooks/useDashboard'
import type { DashboardProject } from '../../../shared/dashboard-contract'

export interface CosmicNavigationActions {
  setTopbarMode: (mode: 'browser' | 'card') => void
  setIsNewTab: (v: boolean) => void
  setShowCompanyObservability: (v: boolean) => void
  setActiveHub: (v: string | null) => void
}

const VOIDS_SLUGS: readonly string[] = ['ashutosh']

/** Navigates to an internal cosmic:// address (e.g. cosmic://Profile Home (Ashutosh)/xomni, cosmic://ashutosh/xomni, cosmic://dashboard). */
export async function navigateCosmicUrl(
  url: string,
  activeCardProject: DashboardProject | null,
  actions: CosmicNavigationActions
): Promise<boolean> {
  if (!url.startsWith('cosmic://')) return false
  const raw = url.slice('cosmic://'.length).trim()
  const lower = raw.toLowerCase()

  actions.setTopbarMode('card')
  actions.setIsNewTab(false)
  actions.setShowCompanyObservability(false)
  actions.setActiveHub(null)
  void window.api?.profiles?.setEmbedVisible?.(false)
  void window.api?.profiles?.clearCardSlackEmbed?.()

  // Match person slug if present
  let targetSlug: string | null = null
  for (const slug of VOIDS_SLUGS) {
    if (lower.includes(slug)) {
      targetSlug = slug
      break
    }
  }

  // Match target tab
  let targetTab = 'dashboard'
  if (lower.includes('xomni') || lower.includes('agent') || lower.includes('ai')) {
    targetTab = 'xomni'
  } else if (lower.includes('about-me') || lower.includes('aboutme')) {
    targetTab = 'smart:about-me'
  } else if (lower.includes('targets') || lower.includes('target')) {
    targetTab = 'smart:targets'
  } else if (lower.includes('check-in') || lower.includes('checkin')) {
    targetTab = 'smart:check-ins'
  } else if (lower.includes('slack')) {
    targetTab = 'slack'
  } else if (lower.includes('teams')) {
    targetTab = 'teams'
  } else if (lower.includes('whatsapp')) {
    targetTab = 'whatsapp'
  } else if (lower.includes('hermes')) {
    targetTab = 'c:preset:hermes'
  } else if (lower.includes('paperclip')) {
    targetTab = 'c:preset:paperclip'
  } else if (lower.includes('openclaw')) {
    targetTab = 'c:preset:openclaw'
  } else if (lower.includes('openfang')) {
    targetTab = 'c:preset:openfang'
  } else if (lower.includes('code-server') || lower.includes('vscode')) {
    targetTab = 'c:preset:code-server'
  } else if (lower.includes('system-health') || lower.includes('health')) {
    targetTab = 'c:preset:system-health'
  }

  if (targetSlug) {
    await openProfileHome(targetSlug)
    useDashboardStore.getState().setBasicNavigation(profileHomeCardId(targetSlug), targetTab)
    return true
  }

  if (activeCardProject) {
    useDashboardStore.getState().setBasicNavigation(activeCardProject.id, targetTab)
    return true
  }

  if (targetTab === 'dashboard') {
    useDashboardStore.getState().openDashboard()
  } else {
    await openProfileHome('ashutosh')
    useDashboardStore.getState().setBasicNavigation(profileHomeCardId('ashutosh'), targetTab)
  }
  return true
}
