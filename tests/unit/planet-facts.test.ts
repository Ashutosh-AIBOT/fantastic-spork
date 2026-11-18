import { describe, expect, it } from 'vitest'
import { planetsOf } from '../../src/shared/cosmos'
import { factsOf } from '../../src/shared/planet-facts'

describe('planet facts', () => {
  it('every Solar System planet has the same seven stat rows', () => {
    for (const p of planetsOf('solar-system')) expect(factsOf(p.id)?.stats.map((r) => r.label), p.id).toEqual(['Diameter', 'Mass', 'Day (one rotation)', 'Year (one orbit)', 'Moons', 'Average temperature', 'Gravity'])
  })
  it('Earth has people and a growth series that rises, 2050 marked as projected', () => {
    const e = factsOf('earth')!
    expect(e.people?.top).toHaveLength(5)
    const v = e.growth!.series.map((s) => s.value)
    expect([...v].sort((a, b) => a - b)).toEqual(v)
    expect(e.growth!.series.at(-1)).toMatchObject({ year: 2050, projected: true })
  })
  it('other planets say nobody lives there and have no growth data', () => {
    expect(factsOf('mars')?.people?.top).toEqual([])
    expect(factsOf('mars')?.growth).toBeUndefined()
  })
  it('a planet with no entry has no facts', () => { expect(factsOf('proxima-b')).toBeUndefined() })
})
