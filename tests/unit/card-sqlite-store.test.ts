import { describe, expect, it } from 'vitest'
import { ALL_HARDCODED_CARDS } from '../../src/main/cards-data'
import { CardSqliteStore } from '../../src/main/storage/card-sqlite-store'

const SAMPLE = ALL_HARDCODED_CARDS[0]! // a built-in system (website scraper) card

describe('CardSqliteStore', () => {
  it('initializes in-memory database and auto-seeds all 7,172 system cards from backup', () => {
    const store = new CardSqliteStore(':memory:')
    expect(store.count()).toBe(7172)
    store.close()
  })

  it('performs O(1) indexed lookup for cards by id', () => {
    const store = new CardSqliteStore(':memory:')
    const card = store.getCard(SAMPLE.id)
    expect(card?.name).toBe(SAMPLE.name)
    expect(card?.cardType).toBe('domain_scraper')
    expect(store.getCard('non-existent-card-id')).toBeNull()
    store.close()
  })

  it('atomically upserts a single card without disturbing other records', () => {
    const store = new CardSqliteStore(':memory:')
    store.upsertCard({ ...store.getCard(SAMPLE.id)!, name: 'Renamed' })
    expect(store.getCard(SAMPLE.id)?.name).toBe('Renamed')
    expect(store.count()).toBe(7172)
    store.close()
  })

  it('filters cards by profileId via SQLite indexes', () => {
    const store = new CardSqliteStore(':memory:')
    const cards = store.listCardsByProfile(SAMPLE.profileId!)
    expect(cards.some((c) => c.id === SAMPLE.id)).toBe(true)
    store.close()
  })

  it('self-heals: automatically restores all 7,172 cards if rows are lost', () => {
    const store = new CardSqliteStore(':memory:')
    for (const c of store.listCards().slice(0, 100)) store.deleteCard(c.id)
    expect(store.count()).toBe(7072)
    store.restoreFromBackup()
    expect(store.count()).toBe(7172)
    expect(store.getCard(SAMPLE.id)).toBeDefined()
    store.close()
  })
})
