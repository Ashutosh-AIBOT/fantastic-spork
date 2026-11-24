import { useEffect } from 'react'
import { isProfileHomeId } from '../../../shared/profile-home'
import { useDashboardStore } from '../hooks/useDashboard'
import { useCosmos, useObservatory, useShowsPeople } from './cosmos'
import { useNavMode } from './nav-mode'

/**
 * Home in Voids Plans is the person's Profile Home card: choosing Home opens it (with the full card screen: tabs, thin bar, sidebars); leaving Home closes it, so it never stays open in Working Space.
 * Mount once, in the top bar.
 */
export function useProfileHomeOpen(): void {
  const mode = useNavMode((s) => s.mode); const view = useObservatory((s) => s.view); const shows = useShowsPeople()
  const slug = personById(usePersonOn(useCosmos((s) => s.path.planet))?.id)?.slug
  const selected = useDashboardStore((s) => s.cosmicSelectedCardId)
  useEffect(() => {
    if (isProfileHomeId(selected) && (mode !== 'home' || view !== 'voidplans' || !shows)) {
      useDashboardStore.getState().setCosmicNavigation('all', null) // left Home or Voids Plans: clear profile home
    }
  }, [mode, view, shows, slug, selected])
}
