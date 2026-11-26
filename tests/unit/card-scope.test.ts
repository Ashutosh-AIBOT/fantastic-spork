import { describe, expect, it } from 'vitest'
import { BASE_CARD_LEVELS, CARD_LEVEL_IDS } from '../../src/shared/card-levels'
import { canRead, childLevelOf, inScope, isInScope, SCOPE_TABLE, sidebarOrderFor, type CardPath } from '../../src/shared/card-scope'

const chain = (...ids: string[]): CardPath => ids.map((id, i) => ({ level: `L${i + 1}` as never, id }))
const earth = chain('L1:the-void', 'L2:v1', 'L3:milky-way', 'L4:orion', 'L5:sol', 'L6:earth')
const mars = chain('L1:the-void', 'L2:v1', 'L3:milky-way', 'L4:orion', 'L5:sol', 'L6:mars')
const earthIndia = chain('L1:the-void', 'L2:v1', 'L3:milky-way', 'L4:orion', 'L5:sol', 'L6:earth', 'L7:india')
const void2Earth = chain('L1:the-void', 'L2:v2', 'L3:milky-way', 'L4:orion', 'L5:sol', 'L6:earth')

describe('P12 card scope: a card reads itself and its descendants only', () => {
  it('a parent reads its child and grandchild', () => {
    expect(isInScope(chain('L1:the-void', 'L2:v1', 'L3:milky-way'), earthIndia)).toBe(true)
    expect(canRead(earth, earthIndia)).toBe(true)
    expect(canRead(earth, earth)).toBe(true)
  })

  it('a child never reads its parent, and siblings never read each other', () => {
    expect(canRead(earthIndia, earth)).toBe(false)
    expect(canRead(earth, mars)).toBe(false)
    expect(canRead(mars, earthIndia)).toBe(false)
  })

  it('the same id under another Void is a different card (no leak between Void 01 and Void 02)', () => {
    expect(canRead(earth, void2Earth)).toBe(false)
    expect(canRead(chain('L1:the-void', 'L2:v2'), earth)).toBe(false)
  })

  it('filters a mixed list to the viewer\'s scope; items without a path are never shown', () => {
    const items = [{ p: earthIndia }, { p: mars }, { p: undefined }, { p: earth }]
    expect(inScope(earth, items, (i) => i.p)).toEqual([{ p: earthIndia }, { p: earth }])
  })

  it('the scope table covers all 12 levels and agrees with the base cards\' child levels', () => {
    for (const lv of CARD_LEVEL_IDS) {
      expect(SCOPE_TABLE[lv]).toBeTruthy()
      expect(childLevelOf(lv)).toBe(BASE_CARD_LEVELS[lv].childLevel)
      expect(SCOPE_TABLE[lv].children === null).toBe(childLevelOf(lv) === null)
    }
  })

  it('every L1–L11 card follows the Profile Home order; L12 keeps its own layout plus logs', () => {
    for (const lv of CARD_LEVEL_IDS.filter((l) => l !== 'L12')) expect(sidebarOrderFor(lv)).toEqual(['start', 'smart-ai', 'our-scope', 'level-extras', 'logs'])
    expect(sidebarOrderFor('L12')).toEqual(['project', 'logs'])
  })
})
