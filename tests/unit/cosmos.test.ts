import { describe, expect, it } from 'vitest'
import data from '../../src/shared/cosmos.json'
import { HOME_PATH, armsOf, galaxies, isEarth, normalizePath, planetsOf, systemsOf } from '../../src/shared/cosmos'

const all = (): Array<{ id: string }> => {
  const gs = (data as { galaxies: Array<{ id: string; arms: Array<{ id: string; systems: Array<{ id: string; planets: Array<{ id: string }> }> }> }> }).galaxies
  return gs.flatMap((g) => [g, ...g.arms.flatMap((a) => [a, ...a.systems.flatMap((s) => [s, ...s.planets])])])
}

describe('cosmos directory', () => {
  it('has permanent ids that are unique across every level', () => {
    const ids = all().map((i) => i.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('lists the 5 real galaxies in order, the Milky Way first', () => {
    expect(galaxies().map((g) => g.id)).toEqual(['milky-way', 'andromeda', 'triangulum', 'whirlpool', 'pinwheel'])
  })
  it('the Milky Way has its 6 arms in order and only the Orion Spur is ours', () => {
    const arms = armsOf('milky-way')
    expect(arms.map((a) => a.id)).toEqual(['scutum-centaurus', 'perseus', 'sagittarius', 'norma', 'outer', 'orion-spur'])
    expect(arms.filter((a) => a.ours).map((a) => a.id)).toEqual(['orion-spur'])
  })
  it('the Orion Spur lists its 5 star systems, the Solar System first', () => {
    expect(systemsOf('orion-spur').map((s) => s.id)).toEqual(['solar-system', 'alpha-centauri', 'barnards-star', 'sirius', 'epsilon-eridani'])
    expect(systemsOf('orion-spur')[1]!.stars).toEqual(['Rigil Kentaurus (Alpha Centauri A)', 'Toliman (Alpha Centauri B)', 'Proxima Centauri'])
  })
  it('the Solar System lists all 8 planets plus Sun and Moon in order', () => {
    expect(planetsOf('solar-system').map((p) => p.name)).toEqual(['Mercury', 'Venus', 'Earth', 'Mars / Mangal', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Sun', 'Moon'])
  })
  it('levels with nothing real below them are empty, not invented', () => {
    expect(armsOf('andromeda')).toEqual([])
    expect(systemsOf('perseus')).toEqual([])
    expect(planetsOf('sirius')).toEqual([])
  })
  it('the home path exists at every level and is Earth', () => {
    expect(isEarth(HOME_PATH)).toBe(true)
    expect(normalizePath(HOME_PATH)).toEqual(HOME_PATH)
  })
  it('normalizePath falls back to the first choice, or an empty level', () => {
    expect(normalizePath(null)).toEqual(HOME_PATH)
    expect(normalizePath({ galaxy: 'andromeda' })).toEqual({ galaxy: 'andromeda', arm: '', system: '', planet: '' })
    expect(normalizePath({ galaxy: 'milky-way', arm: 'perseus' })).toEqual({ galaxy: 'milky-way', arm: 'perseus', system: '', planet: '' })
    expect(normalizePath({ galaxy: 'nope', arm: 'x' })).toEqual(HOME_PATH)
    expect(normalizePath({ galaxy: 'milky-way', arm: 'orion-spur', system: 'barnards-star' }).planet).toBe('barnard-b')
  })
})

describe('cosmos life and icons', () => {
  it('only Earth is a place where life is possible, and every Solar System planet says why', async () => {
    const { lifeOf, planetsOf: planets } = await import('../../src/shared/cosmos')
    expect(planets('solar-system').filter((p) => lifeOf(p.id).possible).map((p) => p.id)).toEqual(['earth'])
    for (const p of planets('solar-system')) expect(lifeOf(p.id).reason.length, p.id).toBeGreaterThan(10)
  })
  it('a planet that says nothing counts as no life', async () => {
    const { lifeOf } = await import('../../src/shared/cosmos')
    expect(lifeOf('proxima-b').possible).toBe(false)
    expect(lifeOf('no-such-planet').possible).toBe(false)
  })
  it('every galaxy, arm and system has its own icon', async () => {
    const { galaxies, armsOf, systemsOf } = await import('../../src/shared/cosmos')
    const items = galaxies().flatMap((g) => [g, ...armsOf(g.id).flatMap((a) => [a, ...systemsOf(a.id)])])
    for (const i of items) expect(i.icon, i.id).toBeTruthy()
  })
})
