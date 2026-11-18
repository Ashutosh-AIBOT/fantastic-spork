import data from './planet-facts.json'

export interface FactRow { label: string; value: string }
export interface PlanetPeople { summary: string; headline: FactRow[]; top: Array<{ name: string; value: string }>; topTitle?: string }
export interface GrowthPoint { year: number; value: number; projected?: boolean }
export interface PlanetGrowth { title: string; unit: string; series: GrowthPoint[]; note?: string }
export interface PlanetFacts { stats: FactRow[]; people?: PlanetPeople; growth?: PlanetGrowth }

const PLANETS = (data as unknown as { planets: Record<string, PlanetFacts> }).planets
export const FACTS_SOURCE = (data as unknown as { source: string; asOf: string })

/** The real numbers behind the three Observatory pages for one planet, or undefined when none are written yet. */
export const factsOf = (planetId: string): PlanetFacts | undefined => PLANETS[planetId]
