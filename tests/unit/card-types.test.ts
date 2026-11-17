import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { CARD_TYPES } from '../../src/shared/card-types'

describe('card types', () => {
  const registry = JSON.parse(readFileSync('src/registry.json', 'utf8')) as { cards: string[] }
  it('every creatable card type points at a registered card folder with a manifest', () => {
    for (const t of CARD_TYPES) {
      expect(registry.cards, t.id).toContain(t.folder)
      expect(existsSync(`src/cards-collection/${t.folder}/card.json`), t.id).toBe(true)
    }
  })
  it('ids are unique', () => {
    expect(new Set(CARD_TYPES.map((t) => t.id)).size).toBe(CARD_TYPES.length)
  })
  it('every registered card can be created', () => {
    const folders = new Set(CARD_TYPES.map((t) => t.folder))
    for (const c of registry.cards) expect(folders.has(c), c).toBe(true)
  })
})
