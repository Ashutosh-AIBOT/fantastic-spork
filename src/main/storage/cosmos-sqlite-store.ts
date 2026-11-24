import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync, StatementSync } from 'node:sqlite'
import { ALL_HARDCODED_COSMOS } from '../cosmos-data'

export class CosmosSqliteStore {
  private readonly db: DatabaseSync
  private readonly filePath: string
  private initialized = false

  private stmtGet?: StatementSync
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

      CREATE TABLE IF NOT EXISTS cosmos_data (
        key TEXT PRIMARY KEY,
        payload_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `)

    this.initialized = true
  }

  private prepareStatements(): void {
    this.stmtGet = this.db.prepare('SELECT payload_json FROM cosmos_data WHERE key = ?')
    this.stmtCount = this.db.prepare('SELECT COUNT(*) AS total FROM cosmos_data')
    this.stmtUpsert = this.db.prepare(`
      INSERT INTO cosmos_data (key, payload_json, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET
        payload_json = excluded.payload_json,
        updated_at = excluded.updated_at
    `)
  }

  public ensureSeeded(): void {
    const row = this.stmtCount?.get() as { total: number } | undefined
    if ((row?.total ?? 0) === 0) {
      const now = new Date().toISOString()
      this.stmtUpsert?.run('cosmos', JSON.stringify(ALL_HARDCODED_COSMOS.cosmos), now)
      this.stmtUpsert?.run('planetFacts', JSON.stringify(ALL_HARDCODED_COSMOS.planetFacts), now)
    }
  }

  public get<T>(key: string): T | null {
    const row = this.stmtGet?.get(key) as { payload_json: string } | undefined
    return row ? (JSON.parse(row.payload_json) as T) : null
  }

  public set(key: string, data: unknown): void {
    const now = new Date().toISOString()
    this.stmtUpsert?.run(key, JSON.stringify(data), now)
  }
}
