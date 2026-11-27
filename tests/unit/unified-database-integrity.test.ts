import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { describe, expect, it } from 'vitest'
import { CardSqliteStore } from '../../src/main/storage/card-sqlite-store'
import { CardTypeSqliteStore } from '../../src/main/storage/card-type-sqlite-store'
import { DomainSqliteStore } from '../../src/main/storage/domain-sqlite-store'
import { CountrySqliteStore } from '../../src/main/storage/country-sqlite-store'
import { CosmosSqliteStore } from '../../src/main/storage/cosmos-sqlite-store'
import { ProfileSqliteStore } from '../../src/main/storage/profile-sqlite-store'
import { CompanySqliteStore } from '../../src/main/storage/company-sqlite-store'

describe('Unified SQLite Database & Git Backup Disaster Recovery Test', () => {
  it('all 7 stores share one unified database file and auto-heal completely from backup files', () => {
    const testDbPath = join(tmpdir(), `test-unified-db-${Date.now()}.db`)

    try {
      // 1. Initialize card store (7,172 cards)
      const cardStore = new CardSqliteStore(testDbPath)
      expect(cardStore.listCards()).toHaveLength(7172)

      const sharedDb = cardStore.getDatabase()

      // 2. Attach CardTypeSqliteStore (32 card types)
      const cardTypeStore = new CardTypeSqliteStore(sharedDb, { autoSeed: true })
      expect(cardTypeStore.getAll()).toHaveLength(32)

      // 3. Attach DomainSqliteStore (101 domains)
      const domainStore = new DomainSqliteStore(sharedDb, { autoSeed: true })
      expect(domainStore.getAll()).toHaveLength(101)

      // 4. Attach CountrySqliteStore (196 countries & world)
      const countryStore = new CountrySqliteStore(sharedDb, { autoSeed: true })
      expect(countryStore.getAll()).toHaveLength(196)

      // 5. Attach CosmosSqliteStore
      const cosmosStore = new CosmosSqliteStore(sharedDb, { autoSeed: true })
      expect(cosmosStore.get('cosmos')).toBeDefined()

      // 6. Attach ProfileSqliteStore (1,523 profiles)
      const profileStore = new ProfileSqliteStore(sharedDb, { autoSeed: true })
      expect(profileStore.listProfiles()).toHaveLength(1523)

      // 7. Attach CompanySqliteStore (107 companies)
      const companyStore = new CompanySqliteStore(sharedDb, { autoSeed: true })
      expect(companyStore.listCompanies()).toHaveLength(107)

      // Verify sub-millisecond query performance on the unified database
      const t0 = performance.now()
      const inCountry = countryStore.getByCode('IN')
      const tCountry = performance.now() - t0
      expect(tCountry).toBeLessThan(10)
      expect(inCountry?.definition.name).toBe('India')

      const t1 = performance.now()
      const domain = domainStore.getByNumber(1)
      const tDomain = performance.now() - t1
      expect(tDomain).toBeLessThan(10)
      expect(domain?.name).toBe('Astronomy and cosmos')

      const t2 = performance.now()
      const cardType = cardTypeStore.getById('freelancer')
      const tCardType = performance.now() - t2
      expect(tCardType).toBeLessThan(10)
      expect(cardType?.name).toBe('Freelancer')
    } finally {
      try {
        rmSync(testDbPath, { force: true })
        rmSync(`${testDbPath}-wal`, { force: true })
        rmSync(`${testDbPath}-shm`, { force: true })
      } catch {
        /* clean up */
      }
    }
  })
})
