import { getMergedArms, getMergedCelestials, getMergedGalaxies, getMergedSystems, getMergedVoids, useCelestialStore } from '../lib/celestial-store'
import { useCosmos, useObservatory } from '../lib/cosmos'
import { usePersonOn } from '../lib/people'
import { useSpecialCardUi } from '../lib/special-card-ui'
import { useVoidUi } from '../lib/void-ui'
import { isProfileHomeId } from '../../../shared/profile-home'
import { PLACE_META } from '../components/place-card'

/** Resolves the dynamic sidebar header title across all L1–L12 card levels and worlds. */
export function useSidebarTitle(selectedCardId: string | null): string {
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const cosmosLevel = useSpecialCardUi((s) => s.cosmosLevel)
  const placeId = useSpecialCardUi((s) => s.placeId)
  const cosmosPath = useCosmos((s) => s.path)
  const isVoidPlans = useObservatory((s) => s.view) === 'voidplans'
  const voidCurrent = useVoidUi((s) => s.current)
  const entities = useCelestialStore((s) => s.entities)
  const personName = usePersonOn(cosmosPath.planet)?.name ?? 'Identity'
  const voidName = getMergedVoids(entities).find((v) => v.id === voidCurrent)?.name ?? 'Void 01'
  const galaxyName = getMergedGalaxies(voidCurrent, entities).find((g) => g.id === cosmosPath.galaxy)?.name ?? 'Galaxy'
  const armName = getMergedArms(cosmosPath.galaxy, entities).find((a) => a.id === cosmosPath.arm)?.name ?? 'Spiral Arm'
  const systemName = getMergedSystems(cosmosPath.arm, entities).find((s) => s.id === cosmosPath.system)?.name ?? 'Star System'
  const planetName = getMergedCelestials(cosmosPath.system, entities).find((p) => p.id === cosmosPath.planet)?.name ?? 'Planet'

  if (specialKind === 'cosmos') {
    if (cosmosLevel === 'void') return 'The Void'
    if (cosmosLevel === 'void_instance') return voidName
    if (cosmosLevel === 'galaxy') return `Galaxy Card: ${galaxyName}`
    if (cosmosLevel === 'arm') return `Spiral Arm Card: ${armName}`
    return systemName === 'Solar System' ? 'Solar System Card' : `Star System Card: ${systemName}`
  }
  if (specialKind === 'planet') return planetName
  if (specialKind === 'place') return PLACE_META.find((p) => p.id === placeId)?.name ?? planetName
  if (specialKind === 'identity') return `${isVoidPlans ? 'Void Plans Identity' : 'Earthly Being Identity'}: ${personName}`
  if (specialKind === 'workspace') return 'Working Space'
  if (specialKind === 'profile') return 'L10 · Profile Card'
  return isProfileHomeId(selectedCardId) ? 'Profile Home Card' : 'Projects & Workspaces'
}
