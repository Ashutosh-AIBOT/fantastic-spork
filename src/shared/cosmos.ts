import data from './cosmos.json'

/** One place on the cosmic path: a galaxy, a spiral arm, a star system or a planet. `ours` marks the user's own path (🌍). */
export interface CosmosLife { possible: boolean; reason: string }
export interface CosmosItem { id: string; name: string; icon?: string; kind?: string; life?: CosmosLife; ours?: boolean; marker?: string; removed?: boolean; note?: string; stars?: string[]; status?: string; moons?: string[] }
export interface CosmosSystem extends CosmosItem { planets: CosmosItem[] }
export interface CosmosArm extends CosmosItem { systems: CosmosSystem[] }
export interface CosmosGalaxy extends CosmosItem { arms: CosmosArm[]; alsoCalled?: string; type?: string }
export interface CosmosPath { galaxy: string; arm: string; system: string; planet: string }

const GALAXIES = (data as unknown as { galaxies: CosmosGalaxy[] }).galaxies
const YOU = (data as unknown as { you: CosmosPath }).you
export const HOME_PATH: CosmosPath = { galaxy: YOU.galaxy, arm: YOU.arm, system: YOU.system, planet: YOU.planet }
const live = <T extends { removed?: boolean }>(items: readonly T[]): T[] => items.filter((i) => !i.removed)

export const galaxies = (): CosmosGalaxy[] => live(GALAXIES)
export const armsOf = (galaxyId: string): CosmosArm[] => live(galaxies().find((g) => g.id === galaxyId)?.arms ?? [])
export const systemsOf = (armId: string): CosmosSystem[] => live(GALAXIES.flatMap((g) => g.arms).find((a) => a.id === armId)?.systems ?? [])
export const planetsOf = (systemId: string): CosmosItem[] => live(GALAXIES.flatMap((g) => g.arms).flatMap((a) => a.systems).find((s) => s.id === systemId)?.planets ?? [])

const NO_LIFE: CosmosLife = { possible: false, reason: 'No life, and no settlement, has been found here yet.' }
/** Whether a person can live on a planet. A planet that says nothing counts as not possible. */
export const lifeOf = (planetId: string): CosmosLife => GALAXIES.flatMap((g) => g.arms).flatMap((a) => a.systems).flatMap((s) => s.planets).find((p) => p.id === planetId)?.life ?? NO_LIFE

/** The name of the deepest place chosen (a planet, or the galaxy when nothing real lies below it). */
export function placeName(p: CosmosPath): string {
  return planetsOf(p.system).find((x) => x.id === p.planet)?.name ?? systemsOf(p.arm).find((x) => x.id === p.system)?.name ?? armsOf(p.galaxy).find((x) => x.id === p.arm)?.name ?? galaxies().find((x) => x.id === p.galaxy)?.name ?? ''
}

/** Earth is where Home and the working spaces live. */
export const isEarth = (p: CosmosPath): boolean => p.galaxy === HOME_PATH.galaxy && p.arm === HOME_PATH.arm && p.system === HOME_PATH.system && p.planet === HOME_PATH.planet

const pickId = (items: readonly { id: string }[], want: string | undefined, home: string): string => {
  if (items.some((i) => i.id === want)) return want!
  return items.some((i) => i.id === home) ? home : (items[0]?.id ?? '')
}

/** A path made valid: a missing or wrong child falls back to the home choice when it is in the list, otherwise the first one. An empty level is ''. */
export function normalizePath(p: Partial<CosmosPath> | null | undefined): CosmosPath {
  const galaxy = pickId(galaxies(), p?.galaxy, HOME_PATH.galaxy)
  const arm = pickId(armsOf(galaxy), p?.arm, HOME_PATH.arm)
  const system = pickId(systemsOf(arm), p?.system, HOME_PATH.system)
  const planet = pickId(planetsOf(system), p?.planet, HOME_PATH.planet)
  return { galaxy, arm, system, planet }
}
