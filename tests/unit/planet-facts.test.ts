import { describe, expect, it } from 'vitest'
import { planetsOf } from '../../src/shared/cosmos'
import { factsOf } from '../../src/shared/planet-facts'

describe('planet facts', () => {
  it('every Solar System planet has the same seven stat rows', () => {
    for (const p of planetsOf('solar-system')) expect(factsOf(p.id)?.stats.map((r) => r.label), p.id).toEqual(['Diameter', 'Mass', 'Day (one rotation)', 'Year (one orbit)', 'Moons', 'Average temperature', 'Gravity'])
  })
  it('a planet with no entry has no facts', () => { expect(factsOf('proxima-b')).toBeUndefined() })
})
