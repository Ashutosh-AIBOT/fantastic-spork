import { describe, expect, it } from 'vitest'
import { loadHardcodedCards, TOTAL_HARDCODED_CARD_COUNT } from '../../src/main/cards-data'

const ALL_HARDCODED_CARDS = loadHardcodedCards()

describe('Card Backup Data Integrity', () => {
  it('the built-in cards are the 7,172 website scraper cards only', () => {
    expect(TOTAL_HARDCODED_CARD_COUNT).toBe(7172)
    expect(ALL_HARDCODED_CARDS).toHaveLength(7172)
    expect(ALL_HARDCODED_CARDS.every((c) => c.cardType === 'domain_scraper')).toBe(true)
  })

  it('every card has mandatory schema properties', () => {
    for (const card of ALL_HARDCODED_CARDS) {
      expect(card.id).toBeTruthy()
      expect(card.name).toBeTruthy()
      expect(card.cardType).toBeTruthy()
    }
  })
})
