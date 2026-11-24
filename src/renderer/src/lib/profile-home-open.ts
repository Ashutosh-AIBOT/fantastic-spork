import { useEffect } from 'react'
import { personById } from '../../../voidsplan'
import { isProfileHomeId, profileHomeCardId } from '../../../shared/profile-home'
import { useDashboardStore } from '../hooks/useDashboard'
import { useCosmos, useObservatory, useShowsPeople } from './cosmos'
import { useNavMode } from './nav-mode'
import { useOpenCard } from './open-card'
import { usePeople, usePersonOn } from './people'
import { switchTo } from './switch'

/** Resolves the slug for the active person, robustly mapping Earth and Voids account IDs. */
export function resolveHomeSlug(person?: { id?: string; name?: string } | null): string {
  if (person?.id === 'vp-person-ashutosh' || person?.id === '95630355-6716-4f06-8ce2-18f4941fd68c' || person?.name?.toLowerCase() === 'ashutosh') {
    return 'ashutosh'
  }
  const byId = personById(person?.id)?.slug
  if (byId) return byId
  const { people, activeId } = usePeople.getState()
  const active = people.find((p) => p.id === activeId)
  if (active) {
    const slug = personById(active.id)?.slug
    if (slug) return slug
    if (active.name.toLowerCase() === 'ashutosh') return 'ashutosh'
  }
  return 'ashutosh'
}

/** Opens the Profile Home card atomically, ensuring the world is void-plans and topbar is card. */
export async function openProfileHome(targetSlug?: string): Promise<void> {
  const planet = useCosmos.getState().path.planet
  const person = usePeople.getState().people.find((p) => p.id === usePeople.getState().activeId && p.planetId === planet)
  const slug = targetSlug || resolveHomeSlug(person)
  const cardId = profileHomeCardId(slug)
  await switchTo({ mode: 'home', view: 'voidplans' })
  useOpenCard.getState().open(cardId)
  useDashboardStore.getState().setCosmicNavigation('all', cardId)
  useDashboardStore.getState().setBasicNavigation(cardId, 'dashboard')
}

/**
 * Home in Voids Plans is the person's Profile Home card: choosing Home opens it (with the full card screen: tabs, thin bar, sidebars); leaving Home closes it, so it never stays open in Working Space.
 * Mount once, in the top bar.
 */
export function useProfileHomeOpen(): void {
  const mode = useNavMode((s) => s.mode); const view = useObservatory((s) => s.view); const shows = useShowsPeople()
  const planet = useCosmos((s) => s.path.planet)
  const person = usePersonOn(planet)
  const slug = resolveHomeSlug(person)
  const selected = useDashboardStore((s) => s.cosmicSelectedCardId)

  useEffect(() => {
    if (mode === 'home') {
      if (view !== 'voidplans') {
        void switchTo({ view: 'voidplans' })
        return
      }
      const cardId = profileHomeCardId(slug)
      if (selected !== cardId) {
        useOpenCard.getState().open(cardId)
        useDashboardStore.getState().setCosmicNavigation('all', cardId)
        useDashboardStore.getState().setBasicNavigation(cardId, 'dashboard')
      }
    } else if (isProfileHomeId(selected)) {
      useDashboardStore.getState().setCosmicNavigation('all', null) // left Home: the card is not part of Working Space
    }
  }, [mode, view, shows, slug, selected])
}
