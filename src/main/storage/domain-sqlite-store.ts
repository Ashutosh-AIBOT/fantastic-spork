import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync, StatementSync } from 'node:sqlite'
import type { KnowledgeDomain } from '../../shared/knowledge-domains'
import { ALL_HARDCODED_DOMAINS } from '../domains-data'

export class DomainSqliteStore {
  private readonly db: DatabaseSync
  private readonly filePath: string
  private initialized = false

  private stmtGetByNumber?: StatementSync
  private stmtListAll?: StatementSync
  private stmtListByGroup?: StatementSync
  private stmtSearch?: StatementSync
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

      CREATE TABLE IF NOT EXISTS domains (
        n INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        group_name TEXT NOT NULL,
        sources INTEGER NOT NULL DEFAULT 0,
        removed INTEGER NOT NULL DEFAULT 0
      );

      CREATE INDEX IF NOT EXISTS idx_domains_group ON domains(group_name);
      CREATE INDEX IF NOT EXISTS idx_domains_name ON domains(name);
    `)

    this.initialized = true
  }

  private prepareStatements(): void {
    this.stmtGetByNumber = this.db.prepare('SELECT * FROM domains WHERE n = ?')
    this.stmtListAll = this.db.prepare('SELECT * FROM domains WHERE removed = 0 ORDER BY n ASC')
    this.stmtListByGroup = this.db.prepare('SELECT * FROM domains WHERE group_name = ? AND removed = 0 ORDER BY n ASC')
    this.stmtSearch = this.db.prepare('SELECT * FROM domains WHERE (name LIKE ? OR group_name LIKE ?) AND removed = 0 ORDER BY n ASC')
    this.stmtCount = this.db.prepare('SELECT COUNT(*) AS total FROM domains')
    this.stmtUpsert = this.db.prepare(`
      INSERT INTO domains (n, name, group_name, sources, removed)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(n) DO UPDATE SET
        name = excluded.name,
        group_name = excluded.group_name,
        sources = excluded.sources,
        removed = excluded.removed
    `)
  }

  public ensureSeeded(): void {
    const row = this.stmtCount?.get() as { total: number } | undefined
    if ((row?.total ?? 0) === 0) {
      this.db.exec('BEGIN TRANSACTION')
      try {
        for (const domain of ALL_HARDCODED_DOMAINS) {
          this.stmtUpsert?.run(
            domain.n,
            domain.name,
            domain.group,
            domain.sources,
            domain.removed ? 1 : 0
          )
        }
        this.db.exec('COMMIT')
      } catch (err) {
        this.db.exec('ROLLBACK')
        throw err
      }
    }
  }

  public getByNumber(n: number): KnowledgeDomain | null {
    const row = this.stmtGetByNumber?.get(n) as Record<string, unknown> | undefined
    return row ? this.mapRow(row) : null
  }

  public getAll(): KnowledgeDomain[] {
    const rows = (this.stmtListAll?.all() ?? []) as Record<string, unknown>[]
    return rows.map((r) => this.mapRow(r))
  }

  public getByGroup(group: string): KnowledgeDomain[] {
    const rows = (this.stmtListByGroup?.all(group) ?? []) as Record<string, unknown>[]
    return rows.map((r) => this.mapRow(r))
  }

  public search(query: string): KnowledgeDomain[] {
    const pattern = `%${query}%`
    const rows = (this.stmtSearch?.all(pattern, pattern) ?? []) as Record<string, unknown>[]
    return rows.map((r) => this.mapRow(r))
  }

  public upsert(domain: KnowledgeDomain): void {
    this.stmtUpsert?.run(
      domain.n,
      domain.name,
      domain.group,
      domain.sources,
      domain.removed ? 1 : 0
    )
  }

  private mapRow(row: Record<string, unknown>): KnowledgeDomain {
    return {
      n: Number(row.n),
      name: String(row.name),
      group: String(row.group_name),
      sources: Number(row.sources),
      removed: Boolean(row.removed)
    }
  }
}
