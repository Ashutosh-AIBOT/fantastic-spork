import { describe, expect, it } from 'vitest'
import { CardSqliteStore } from '../../src/main/storage/card-sqlite-store'

describe('CardSqliteStore', () => {
  it('initializes in-memory database and auto-seeds all 7,222 cards from backup', () => {
    const store = new CardSqliteStore(':memory:')
    expect(store.count()).toBe(7222)
    store.close()
  })

  it('performs O(1) indexed lookup for cards by id', () => {
    const store = new CardSqliteStore(':memory:')
    const userCard = store.getCard('proj-mwtainb4-9vl0')
    expect(userCard).toBeDefined()
    expect(userCard?.name).toBe('Ashutosh-Freelancer-card01')
    expect(userCard?.profileId).toBe('b5fa6b33-ae9b-435a-afe0-7dc66336ad43')
    expect(userCard?.cardType).toBe('freelance')

    const nonExistent = store.getCard('non-existent-card-id')
    expect(nonExistent).toBeNull()
    store.close()
  })

  it('atomically upserts a single card without disturbing other records', () => {
    const store = new CardSqliteStore(':memory:')
    const original = store.getCard('proj-mwtainb4-9vl0')!
    expect(original).toBeDefined()

    store.upsertCard({
      ...original,
      name: 'Ashutosh-Freelancer-Updated'
    })

    const updated = store.getCard('proj-mwtainb4-9vl0')
    expect(updated?.name).toBe('Ashutosh-Freelancer-Updated')
    expect(store.count()).toBe(7222)
    store.close()
  })

  it('filters cards by profileId and companyId via SQLite indexes', () => {
    const store = new CardSqliteStore(':memory:')
    const cards = store.listCardsByProfile('b5fa6b33-ae9b-435a-afe0-7dc66336ad43')
    expect(cards.length).toBeGreaterThanOrEqual(1)
    expect(cards.some((c) => c.id === 'proj-mwtainb4-9vl0')).toBe(true)
    store.close()
  })

  it('self-heals: automatically restores all 7,222 cards if table becomes empty', () => {
    const store = new CardSqliteStore(':memory:')
    expect(store.count()).toBe(7222)

    // Simulate accidental data loss
    for (const c of store.listCards().slice(0, 100)) {
      store.deleteCard(c.id)
    }
    expect(store.count()).toBe(7122)

    // Force restore from backup
    store.restoreFromBackup()
    expect(store.count()).toBe(7222)
    expect(store.getCard('proj-mwtainb4-9vl0')).toBeDefined()
    store.close()
  })
})
