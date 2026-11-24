import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync, StatementSync } from 'node:sqlite'
import type { CountryData } from '../../All-Scrapping/countries-scrapper'
import { ALL_HARDCODED_COUNTRIES } from '../countries-data'

export class CountrySqliteStore {
  private readonly db: DatabaseSync
  private readonly filePath: string
  private initialized = false

  private stmtGetByCode?: StatementSync
  private stmtListAll?: StatementSync
  private stmtListByContinent?: StatementSync
  private stmtUpsert?: StatementSync
  private stmtCount?: StatementSync

  constructor(filePathOrDb: string | DatabaseSync, options: { autoSeed?: boolean } = {}) {
    if (typeof filePathOrDb === 'string') {
      this.filePath = filePathOrDb
      if (filePathOrDb !== ':memory:') {
        mkdirSync(dirname(filePathOrDb), { recursive: true })
      }
      this.db = new DatabaseSync(filePathOrDb)
    } else {
      this.db = filePathOrDb
      this.filePath = ':shared:'
    }
    this.initSchema()
    this.prepareStatements()
    const isUserDataDir = typeof filePathOrDb === 'string' && (filePathOrDb.includes('.config/cosmic-dashboard') || filePathOrDb.includes('AppData/Roaming/cosmic-dashboard') || filePathOrDb.includes('Application Support/cosmic-dashboard'))
    const shouldSeed = options.autoSeed ?? isUserDataDir
    if (shouldSeed) {
      this.ensureSeeded()
    }
  }

  public getDbPath(): string {
    return this.filePath
  }

  private initSchema(): void {
    if (this.initialized) return

    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;

      CREATE TABLE IF NOT EXISTS countries (
        code TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        continent TEXT NOT NULL,
        iso3 TEXT,
        currency TEXT,
        capital TEXT,
        region TEXT,
        income TEXT,
        lat REAL,
        lon REAL,
        updated_at TEXT,
        money_json TEXT NOT NULL,
        indicators_json TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_countries_continent ON countries(continent);
      CREATE INDEX IF NOT EXISTS idx_countries_name ON countries(name);
    `)

    this.initialized = true
  }

  private prepareStatements(): void {
    this.stmtGetByCode = this.db.prepare('SELECT * FROM countries WHERE code = ?')
    this.stmtListAll = this.db.prepare('SELECT * FROM countries ORDER BY name ASC')
    this.stmtListByContinent = this.db.prepare('SELECT * FROM countries WHERE continent = ? ORDER BY name ASC')
    this.stmtCount = this.db.prepare('SELECT COUNT(*) AS total FROM countries')
    this.stmtUpsert = this.db.prepare(`
      INSERT INTO countries (code, name, continent, iso3, currency, capital, region, income, lat, lon, updated_at, money_json, indicators_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(code) DO UPDATE SET
        name = excluded.name,
        continent = excluded.continent,
        iso3 = excluded.iso3,
        currency = excluded.currency,
        capital = excluded.capital,
        region = excluded.region,
        income = excluded.income,
        lat = excluded.lat,
        lon = excluded.lon,
        updated_at = excluded.updated_at,
        money_json = excluded.money_json,
        indicators_json = excluded.indicators_json
    `)
  }

  public ensureSeeded(): void {
    const row = this.stmtCount?.get() as { total: number } | undefined
    if ((row?.total ?? 0) === 0) {
      this.db.exec('BEGIN TRANSACTION')
      try {
        for (const country of ALL_HARDCODED_COUNTRIES) {
          this.upsert(country)
        }
        this.db.exec('COMMIT')
      } catch (err) {
        this.db.exec('ROLLBACK')
        throw err
      }
    }
  }

  public getByCode(code: string): CountryData | null {
    const row = this.stmtGetByCode?.get(code.toUpperCase()) as Record<string, unknown> | undefined
    return row ? this.mapRow(row) : null
  }

  public getAll(): CountryData[] {
    const rows = (this.stmtListAll?.all() ?? []) as Record<string, unknown>[]
    return rows.map((r) => this.mapRow(r))
  }

  public getByContinent(continent: string): CountryData[] {
    const rows = (this.stmtListByContinent?.all(continent.toUpperCase()) ?? []) as Record<string, unknown>[]
    return rows.map((r) => this.mapRow(r))
  }

  public upsert(country: CountryData): void {
    const def = country.definition
    this.stmtUpsert?.run(
      def.code,
      def.name,
      def.continent,
      def.iso3 ?? null,
      def.currency ?? null,
      def.capital ?? null,
      def.region ?? null,
      def.income ?? null,
      def.lat ?? null,
      def.lon ?? null,
      country.updatedAt ?? null,
      JSON.stringify(country.money ?? {}),
      JSON.stringify(country.indicators ?? [])
    )
  }

  private mapRow(row: Record<string, unknown>): CountryData {
    return {
      definition: {
        code: String(row.code),
        name: String(row.name),
        continent: String(row.continent),
        iso3: row.iso3 ? String(row.iso3) : null,
        currency: row.currency ? String(row.currency) : null,
        capital: row.capital ? String(row.capital) : null,
        region: row.region ? String(row.region) : null,
        income: row.income ? String(row.income) : null,
        lat: row.lat !== null && row.lat !== undefined ? Number(row.lat) : null,
        lon: row.lon !== null && row.lon !== undefined ? Number(row.lon) : null
      },
      updatedAt: row.updated_at ? String(row.updated_at) : null,
      money: row.money_json ? JSON.parse(String(row.money_json)) : {
        currency: null, perUsd: null, perEur: null, perGbp: null,
        goldUsdPerOz: null, silverUsdPerOz: null, goldPerGramLocal: null, silverPerGramLocal: null,
        ratesAt: null, metalsAt: null
      },
      indicators: row.indicators_json ? JSON.parse(String(row.indicators_json)) : []
    }
  }
}
