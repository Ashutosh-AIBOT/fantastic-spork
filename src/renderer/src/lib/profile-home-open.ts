import { useEffect, useRef } from 'react'
import { lifeOf } from '../../../shared/cosmos'
import { personById } from '../../../voidsplan'
import { isProfileHomeId, profileHomeCardId, profileHomeIdForProfile } from '../../../shared/profile-home'
import { useDashboardStore } from '../hooks/useDashboard'
import { useProfileStore } from '../hooks/useProfiles'
import { useActiveCompanyId } from './active-company'
import { useAgentPages } from './agent-pages'
import { useCosmos, useObservatory, useShowsPeople } from './cosmos'
import { useCosmosInfo } from './cosmos-info'
import { useCountryUi } from './country-ui'
import { useNavMode } from './nav-mode'
import { useObserverUi } from './observer-ui'
import { useOpenCard } from './open-card'
import { usePeople, usePersonOn } from './people'
import { useSpecialCardUi } from './special-card-ui'
import { switchTo } from './switch'
import { useWorld, worldReady } from './world'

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

type HomeProfile = { id?: string; customName?: string; displayName?: string; companyId?: string } | null | undefined

/** The Profile Home card id of a profile, known without opening it (its smart_ai project, else the derived id). */
export function profileHomeOf(profile: HomeProfile): { cardId: string; companyId?: string } {
  const projects = useDashboardStore.getState().snapshot?.projects ?? []
  const byProfile = profile?.id ? projects.find((p) => p.project.cardType === 'smart_ai' && p.project.profileId === profile.id)?.project : undefined
  const cardId = byProfile?.id ?? (profile?.id ? profileHomeIdForProfile(profile.id) : profileHomeCardId(resolveHomeSlug({ name: profile?.customName || profile?.displayName })))
  return { cardId, companyId: byProfile?.companyId ?? profile?.companyId }
}

/** Opens the active profile's own Profile Home card right in the current world/view (never hijacking to Void Plans). */
export async function openProfileHomeForProfile(profile?: { id?: string; customName?: string; displayName?: string; companyId?: string } | null): Promise<void> {
  const clearOverlays = (): void => {
    useSpecialCardUi.getState().closeSpecialCard()
    useAgentPages.getState().close()
    useCosmosInfo.getState().close()
    useCountryUi.getState().close()
    useObserverUi.getState().hide()
  }
  clearOverlays()
  const store = useDashboardStore.getState()
  if (!store.snapshot && typeof window !== 'undefined' && typeof window.api?.dashboard?.getSnapshot === 'function') {
    await store.loadSnapshot().catch(() => undefined)
  }
  const { cardId, companyId } = profileHomeOf(profile)
  if (companyId) {
    useActiveCompanyId.setState({ id: companyId })
  }
  clearOverlays()
  useDashboardStore.getState().setCosmicNavigation('all', cardId)
  useDashboardStore.getState().setBasicNavigation(cardId, 'dashboard')
  useDashboardStore.getState().openDashboard()
  setTimeout(() => useOpenCard.getState().open(cardId), 0)
}

/** Opens the full Profile Home card (Start, Smart AI: Xomni/Hermes/Paperclip/OpenClaw, Ways to earn, My Computer) while keeping the top bar visible. */
export async function openProfileHomeCardOnly(targetSlug?: string): Promise<void> {
  const cosmos = useCosmos.getState()
  if (!lifeOf(cosmos.path.planet).possible) cosmos.goHome()
  const planet = useCosmos.getState().path.planet
  const person = usePeople.getState().people.find((p) => p.id === usePeople.getState().activeId && p.planetId === planet)
  const slug = targetSlug || resolveHomeSlug(person)
  const cardId = profileHomeCardId(slug)
  const clearOverlays = (): void => {
    useSpecialCardUi.getState().closeSpecialCard()
    useAgentPages.getState().close()
    useCosmosInfo.getState().close()
    useCountryUi.getState().close()
    useObserverUi.getState().hide()
  }
  clearOverlays()
  await switchTo({ view: 'voidplans' })
  const hasCard = useDashboardStore.getState().snapshot?.projects.some((p) => p.project.id === cardId)
  if (!hasCard && typeof window !== 'undefined' && typeof window.api?.dashboard?.getSnapshot === 'function') {
    await useDashboardStore.getState().loadSnapshot().catch(() => undefined)
  }
  const cardEntry = useDashboardStore.getState().snapshot?.projects.find((p) => p.project.id === cardId)
  if (cardEntry?.project.companyId) {
    useActiveCompanyId.setState({ id: cardEntry.project.companyId })
  }
  clearOverlays()
  useDashboardStore.getState().setCosmicNavigation('all', cardId)
  useDashboardStore.getState().setBasicNavigation(cardId, 'dashboard')
  useDashboardStore.getState().openDashboard()
  setTimeout(() => useOpenCard.getState().open(cardId), 0)
}

/** Opens the active person/profile's Profile Home card in the current world (without hijacking Earthly Being into Void Plans). */
export async function openProfileHome(targetSlug?: string): Promise<void> {
  const cosmos = useCosmos.getState()
  if (!lifeOf(cosmos.path.planet).possible) cosmos.goHome()
  const view = useObservatory.getState().view
  if (view === 'voidplans') {
    const planet = useCosmos.getState().path.planet
    const person = usePeople.getState().people.find((p) => p.id === usePeople.getState().activeId && p.planetId === planet)
    const slug = targetSlug || resolveHomeSlug(person)
    const cardId = profileHomeCardId(slug)
    await switchTo({ mode: 'home', view: 'voidplans' })
    const hasCard = useDashboardStore.getState().snapshot?.projects.some((p) => p.project.id === cardId)
    if (!hasCard && typeof window !== 'undefined' && typeof window.api?.dashboard?.getSnapshot === 'function') {
      await useDashboardStore.getState().loadSnapshot().catch(() => undefined)
    }
    useOpenCard.getState().open(cardId)
    useDashboardStore.getState().setCosmicNavigation('all', cardId)
    useDashboardStore.getState().setBasicNavigation(cardId, 'dashboard')
    return
  }
  const { profiles, activeProfileId } = useProfileStore.getState()
  const activeProfile = profiles.find((p) => p.id === activeProfileId) ?? profiles[0] ?? null
  await openProfileHomeForProfile(activeProfile)
}

/**
 * Home in Voids Plans is the person's Profile Home card: choosing Home opens it (with the full card screen: tabs, thin bar, sidebars); leaving Home closes it, so it never stays open in Working Space.
 * In Earthly Being, Home stays in Earthly Being (`view === 'people'`) without switching worlds.
 * Mount once, in the top bar.
 */
export function useProfileHomeOpen(): void {
  const mode = useNavMode((s) => s.mode)
  const view = useObservatory((s) => s.view)
  const shows = useShowsPeople()
  const planet = useCosmos((s) => s.path.planet)
  const person = usePersonOn(planet)
  const slug = resolveHomeSlug(person)
  const cardId = profileHomeCardId(slug)
  const selected = useDashboardStore((s) => s.cosmicSelectedCardId)
  const world = useWorld((s) => s.world)
  const ready = useWorld(worldReady)
  const hasCard = useDashboardStore((s) => Boolean(s.snapshot?.projects.some((p) => p.project.id === cardId)))
  const prevModeRef = useRef(mode)
  /** A card the person opened from the top bar (Place, Identity, Workspace, Profile…) is never replaced by Profile Home. */
  const specialOpen = useSpecialCardUi((s) => s.activeKind !== null)

  useEffect(() => {
    const prevMode = prevModeRef.current
    prevModeRef.current = mode
    if (mode === 'home') {
      if (!lifeOf(planet).possible) {
        useCosmos.getState().goHome()
        return
      }
      if (view !== 'voidplans') {
        return
      }
      if (ready && world === 'void-plans' && !hasCard && typeof window !== 'undefined' && typeof window.api?.dashboard?.getSnapshot === 'function') {
        void useDashboardStore.getState().loadSnapshot().catch(() => undefined)
      }
      if (selected !== cardId && !specialOpen) {
        useOpenCard.getState().open(cardId)
        useDashboardStore.getState().setCosmicNavigation('all', cardId)
        useDashboardStore.getState().setBasicNavigation(cardId, 'dashboard')
      }
    } else if (prevMode === 'home' && isProfileHomeId(selected)) {
      useDashboardStore.getState().setCosmicNavigation('all', null) // left Home: the card is not part of Working Space
    }
  }, [mode, view, shows, planet, slug, cardId, selected, world, ready, hasCard, specialOpen])
}
