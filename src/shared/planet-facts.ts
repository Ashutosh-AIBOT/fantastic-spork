import data from './planet-facts.json'

export interface FactRow { label: string; value: string }
export interface PlanetFacts { stats: FactRow[] }

const PLANETS = (data as unknown as { planets: Record<string, PlanetFacts> }).planets
export const FACTS_SOURCE = (data as unknown as { source: string; asOf: string })

/** The real numbers behind the Planet Stats page for one planet, or undefined when none are written yet. */
export const factsOf = (planetId: string): PlanetFacts | undefined => PLANETS[planetId]
