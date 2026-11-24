import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync, StatementSync } from 'node:sqlite'
import { ALL_HARDCODED_CARD_TYPES, type BackupCardType } from '../card-types-data'

export class CardTypeSqliteStore {
  private readonly db: DatabaseSync
  private readonly filePath: string
  private initialized = false

  private stmtGetById?: StatementSync
  private stmtGetByFolder?: StatementSync
  private stmtListAll?: StatementSync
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

      CREATE TABLE IF NOT EXISTS card_types (
        id TEXT PRIMARY KEY,
        folder TEXT NOT NULL,
        name TEXT NOT NULL,
        icon TEXT NOT NULL,
        version TEXT NOT NULL,
        powers_json TEXT,
        agent_json TEXT,
        presets_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_card_types_folder ON card_types(folder);
    `)

    this.initialized = true
  }

  private prepareStatements(): void {
    this.stmtGetById = this.db.prepare('SELECT * FROM card_types WHERE id = ? OR folder = ?')
    this.stmtGetByFolder = this.db.prepare('SELECT * FROM card_types WHERE folder = ?')
    this.stmtListAll = this.db.prepare('SELECT * FROM card_types ORDER BY name ASC')
    this.stmtCount = this.db.prepare('SELECT COUNT(*) AS total FROM card_types')
    this.stmtUpsert = this.db.prepare(`
      INSERT INTO card_types (id, folder, name, icon, version, powers_json, agent_json, presets_json, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        folder = excluded.folder,
        name = excluded.name,
        icon = excluded.icon,
        version = excluded.version,
        powers_json = excluded.powers_json,
        agent_json = excluded.agent_json,
        presets_json = excluded.presets_json,
        updated_at = excluded.updated_at
    `)
  }

  public ensureSeeded(): void {
    const row = this.stmtCount?.get() as { total: number } | undefined
    if ((row?.total ?? 0) === 0) {
      const now = new Date().toISOString()
      this.db.exec('BEGIN TRANSACTION')
      try {
        for (const card of ALL_HARDCODED_CARD_TYPES) {
          this.stmtUpsert?.run(
            card.id,
            card.folder,
            card.name,
            card.icon,
            card.version,
            JSON.stringify(card.powers ?? {}),
            JSON.stringify(card.agent ?? {}),
            JSON.stringify(card.presets ?? []),
            now
          )
        }
        this.db.exec('COMMIT')
      } catch (err) {
        this.db.exec('ROLLBACK')
        throw err
      }
    }
  }

  public getById(id: string): BackupCardType | null {
    const row = this.stmtGetById?.get(id, id) as Record<string, unknown> | undefined
    return row ? this.mapRow(row) : null
  }

  public getByFolder(folder: string): BackupCardType | null {
    const row = this.stmtGetByFolder?.get(folder) as Record<string, unknown> | undefined
    return row ? this.mapRow(row) : null
  }

  public getAll(): BackupCardType[] {
    const rows = (this.stmtListAll?.all() ?? []) as Record<string, unknown>[]
    return rows.map((r) => this.mapRow(r))
  }

  public upsert(card: BackupCardType): void {
    const now = new Date().toISOString()
    this.stmtUpsert?.run(
      card.id,
      card.folder,
      card.name,
      card.icon,
      card.version,
      JSON.stringify(card.powers ?? {}),
      JSON.stringify(card.agent ?? {}),
      JSON.stringify(card.presets ?? []),
      now
    )
  }

  private mapRow(row: Record<string, unknown>): BackupCardType {
    return {
      id: String(row.id),
      folder: String(row.folder),
      name: String(row.name),
      icon: String(row.icon),
      version: String(row.version),
      powers: row.powers_json ? JSON.parse(String(row.powers_json)) : undefined,
      agent: row.agent_json ? JSON.parse(String(row.agent_json)) : undefined,
      presets: row.presets_json ? JSON.parse(String(row.presets_json)) : []
    }
  }
}
