import { useEffect } from 'react'
import { personById } from '../../../voidsplan'
import { isProfileHomeId, profileHomeCardId } from '../../../shared/profile-home'
import { useDashboardStore } from '../hooks/useDashboard'
import { useCosmos, useObservatory, useShowsPeople } from './cosmos'
import { useNavMode } from './nav-mode'
import { useOpenCard } from './open-card'
import { usePersonOn } from './people'

/**
 * Home in Voids Plans is the person's Profile Home card: choosing Home opens it (with the full card screen: tabs, thin bar, sidebars); leaving Home closes it, so it never stays open in Working Space.
 * Mount once, in the top bar.
 */
export function useProfileHomeOpen(): void {
  const mode = useNavMode((s) => s.mode); const view = useObservatory((s) => s.view); const shows = useShowsPeople()
  const planet = useCosmos((s) => s.path.planet)
  const person = usePersonOn(planet)
  const slug = personById(person?.id)?.slug
  const selected = useDashboardStore((s) => s.cosmicSelectedCardId)
  useEffect(() => {
    if (mode === 'home' && view === 'voidplans' && shows && slug) {
      if (selected !== profileHomeCardId(slug)) useOpenCard.getState().open(profileHomeCardId(slug))
    } else if (isProfileHomeId(selected)) {
      useDashboardStore.getState().setCosmicNavigation('all', null) // left Home: the card is not part of Working Space
    }
  }, [mode, view, shows, slug, selected])
}
