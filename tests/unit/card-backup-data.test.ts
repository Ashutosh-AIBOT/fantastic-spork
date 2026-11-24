import { describe, expect, it } from 'vitest'
import {
  ALL_HARDCODED_CARDS,
  CONTENT_CREATION_CARDS,
  DOMAIN_SCRAPER_CARDS,
  FREELANCE_CARDS,
  SMART_AI_CARDS,
  TOTAL_HARDCODED_CARD_COUNT,
  getBackupCardById
} from '../../src/main/cards-data'

describe('Card Backup Data Integrity', () => {
  it('contains exactly 7,222 hardcoded cards across all categories', () => {
    expect(TOTAL_HARDCODED_CARD_COUNT).toBe(7222)
    expect(ALL_HARDCODED_CARDS).toHaveLength(7222)
    expect(FREELANCE_CARDS).toHaveLength(15)
    expect(CONTENT_CREATION_CARDS).toHaveLength(28)
    expect(SMART_AI_CARDS).toHaveLength(7)
    expect(DOMAIN_SCRAPER_CARDS).toHaveLength(7172)
  })

  it('guarantees unique IDs for all 7,222 cards', () => {
    const ids = new Set(ALL_HARDCODED_CARDS.map((c) => c.id))
    expect(ids.size).toBe(7222)
  })

  it('preserves the active user card (Ashutosh-Freelancer-card01)', () => {
    const card = getBackupCardById('proj-mwtainb4-9vl0')
    expect(card).toBeDefined()
    expect(card?.name).toBe('Ashutosh-Freelancer-card01')
    expect(card?.cardType).toBe('freelance')
  })

  it('every card has mandatory schema properties', () => {
    for (const card of ALL_HARDCODED_CARDS) {
      expect(card.id).toBeTruthy()
      expect(card.name).toBeTruthy()
      expect(card.cardType).toBeTruthy()
    }
  })
})
