import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync, StatementSync } from 'node:sqlite'
import type { Company } from '../../shared/company-contract'
import { ALL_HARDCODED_COMPANIES } from '../companies-data'

export class CompanySqliteStore {
  private readonly db: DatabaseSync
  private readonly filePath: string
  private initialized = false

  private stmtGetCompany?: StatementSync
  private stmtUpsertCompany?: StatementSync
  private stmtDeleteCompany?: StatementSync
  private stmtListCompanies?: StatementSync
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
      this.ensureHardcodedCompanies()
    }
  }

  public getDbPath(): string {
    return this.filePath
  }

  public getDatabase(): DatabaseSync {
    return this.db
  }

  private initSchema(): void {
    if (this.initialized) return

    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;

      CREATE TABLE IF NOT EXISTS companies (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_companies_name ON companies(name);
    `)

    this.initialized = true
  }

  private prepareStatements(): void {
    this.stmtGetCompany = this.db.prepare('SELECT payload_json FROM companies WHERE id = ?')
    this.stmtUpsertCompany = this.db.prepare(`
      INSERT INTO companies (id, name, payload_json, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        payload_json = excluded.payload_json,
        updated_at = excluded.updated_at
    `)
    this.stmtDeleteCompany = this.db.prepare('DELETE FROM companies WHERE id = ?')
    this.stmtListCompanies = this.db.prepare('SELECT payload_json FROM companies ORDER BY created_at ASC')
    this.stmtCount = this.db.prepare('SELECT count(*) as count FROM companies')
  }

  private ensureHardcodedCompanies(): void {
    const currentCount = this.count()
    if (currentCount === 0) {
      this.upsertCompaniesBatch(ALL_HARDCODED_COMPANIES)
      return
    }

    if (currentCount < ALL_HARDCODED_COMPANIES.length) {
      const checkStmt = this.db.prepare('SELECT 1 FROM companies WHERE id = ?')
      const missing: Company[] = []
      for (const c of ALL_HARDCODED_COMPANIES) {
        if (!checkStmt.get(c.id)) {
          missing.push(c)
        }
      }
      if (missing.length > 0) {
        this.upsertCompaniesBatch(missing)
      }
    }
  }

  public count(): number {
    const row = this.stmtCount?.get() as { count: number } | undefined
    return row?.count ?? 0
  }

  public getCompany(id: string): Company | null {
    const row = this.stmtGetCompany?.get(id) as { payload_json: string } | undefined
    if (!row) return null
    try {
      return JSON.parse(row.payload_json) as Company
    } catch {
      return null
    }
  }

  public listCompanies(): Company[] {
    const rows = (this.stmtListCompanies?.all() ?? []) as Array<{ payload_json: string }>
    const companies: Company[] = []
    for (const row of rows) {
      try {
        companies.push(JSON.parse(row.payload_json) as Company)
      } catch {
        // Skip malformed entries
      }
    }
    return companies
  }

  public upsertCompany(company: Company): void {
    const now = new Date().toISOString()
    const payloadJson = JSON.stringify(company)
    this.stmtUpsertCompany?.run(
      company.id,
      company.name,
      payloadJson,
      company.createdAt || now,
      company.updatedAt || now
    )
  }

  public upsertCompaniesBatch(companies: readonly Company[]): void {
    if (companies.length === 0) return
    this.db.exec('BEGIN TRANSACTION;')
    try {
      const now = new Date().toISOString()
      for (const company of companies) {
        const payloadJson = JSON.stringify(company)
        this.stmtUpsertCompany?.run(
          company.id,
          company.name,
          payloadJson,
          company.createdAt || now,
          company.updatedAt || now
        )
      }
      this.db.exec('COMMIT;')
    } catch (err) {
      this.db.exec('ROLLBACK;')
      throw err
    }
  }

  public deleteCompany(id: string): void {
    this.stmtDeleteCompany?.run(id)
  }

  public close(): void {
    if (this.filePath !== ':shared:') {
      this.db.close()
    }
  }
}
