import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync, StatementSync } from 'node:sqlite'
import type { Profile } from '../../shared/types'
import { loadHardcodedProfiles, TOTAL_HARDCODED_PROFILES } from '../profiles-data'

export class ProfileSqliteStore {
  private readonly db: DatabaseSync
  private readonly filePath: string
  private initialized = false

  private stmtGetProfile?: StatementSync
  private stmtUpsertProfile?: StatementSync
  private stmtDeleteProfile?: StatementSync
  private stmtListProfiles?: StatementSync
  private stmtListByCompany?: StatementSync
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
      this.ensureHardcodedProfiles()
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

      CREATE TABLE IF NOT EXISTS profiles (
        id TEXT PRIMARY KEY,
        company_id TEXT,
        display_name TEXT NOT NULL,
        google_auth_status TEXT NOT NULL,
        account_scope TEXT,
        muted INTEGER NOT NULL DEFAULT 0,
        hidden_in_sidebar INTEGER NOT NULL DEFAULT 0,
        payload_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_profiles_company_id ON profiles(company_id);
      CREATE INDEX IF NOT EXISTS idx_profiles_google_auth ON profiles(google_auth_status);
    `)

    this.initialized = true
  }

  private prepareStatements(): void {
    this.stmtGetProfile = this.db.prepare('SELECT payload_json FROM profiles WHERE id = ?')
    this.stmtUpsertProfile = this.db.prepare(`
      INSERT INTO profiles (
        id, company_id, display_name, google_auth_status, account_scope,
        muted, hidden_in_sidebar, payload_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        company_id = excluded.company_id,
        display_name = excluded.display_name,
        google_auth_status = excluded.google_auth_status,
        account_scope = excluded.account_scope,
        muted = excluded.muted,
        hidden_in_sidebar = excluded.hidden_in_sidebar,
        payload_json = excluded.payload_json,
        updated_at = excluded.updated_at
    `)
    this.stmtDeleteProfile = this.db.prepare('DELETE FROM profiles WHERE id = ?')
    this.stmtListProfiles = this.db.prepare('SELECT payload_json FROM profiles ORDER BY created_at ASC')
    this.stmtListByCompany = this.db.prepare('SELECT payload_json FROM profiles WHERE company_id = ? ORDER BY created_at ASC')
    this.stmtCount = this.db.prepare('SELECT count(*) as count FROM profiles')
  }

  private ensureHardcodedProfiles(): void {
    const currentCount = this.count()
    if (currentCount === 0) {
      this.upsertProfilesBatch(loadHardcodedProfiles())
      return
    }

    if (currentCount < TOTAL_HARDCODED_PROFILES) {
      const checkStmt = this.db.prepare('SELECT 1 FROM profiles WHERE id = ?')
      const missing: Profile[] = []
      for (const p of loadHardcodedProfiles()) {
        if (!checkStmt.get(p.id)) {
          missing.push(p)
        }
      }
      if (missing.length > 0) {
        this.upsertProfilesBatch(missing)
      }
    }
  }

  public count(): number {
    const row = this.stmtCount?.get() as { count: number } | undefined
    return row?.count ?? 0
  }

  public getProfile(id: string): Profile | null {
    const row = this.stmtGetProfile?.get(id) as { payload_json: string } | undefined
    if (!row) return null
    try {
      return JSON.parse(row.payload_json) as Profile
    } catch {
      return null
    }
  }

  public listProfiles(): Profile[] {
    const rows = (this.stmtListProfiles?.all() ?? []) as Array<{ payload_json: string }>
    const profiles: Profile[] = []
    for (const row of rows) {
      try {
        profiles.push(JSON.parse(row.payload_json) as Profile)
      } catch {
        // Skip malformed entries
      }
    }
    return profiles
  }

  public listProfilesByCompany(companyId: string): Profile[] {
    const rows = (this.stmtListByCompany?.all(companyId) ?? []) as Array<{ payload_json: string }>
    const profiles: Profile[] = []
    for (const row of rows) {
      try {
        profiles.push(JSON.parse(row.payload_json) as Profile)
      } catch {
        // Skip malformed entries
      }
    }
    return profiles
  }

  public upsertProfile(profile: Profile): void {
    const now = new Date().toISOString()
    const payloadJson = JSON.stringify(profile)
    this.stmtUpsertProfile?.run(
      profile.id,
      profile.companyId ?? null,
      profile.displayName || profile.id,
      profile.googleAuthStatus || 'not-signed-in',
      profile.accountScope ?? null,
      profile.muted ? 1 : 0,
      profile.hiddenInSidebar ? 1 : 0,
      payloadJson,
      profile.createdAt || now,
      now
    )
  }

  public upsertProfilesBatch(profiles: readonly Profile[]): void {
    if (profiles.length === 0) return
    this.db.exec('BEGIN TRANSACTION;')
    try {
      const now = new Date().toISOString()
      for (const profile of profiles) {
        const payloadJson = JSON.stringify(profile)
        this.stmtUpsertProfile?.run(
          profile.id,
          profile.companyId ?? null,
          profile.displayName || profile.id,
          profile.googleAuthStatus || 'not-signed-in',
          profile.accountScope ?? null,
          profile.muted ? 1 : 0,
          profile.hiddenInSidebar ? 1 : 0,
          payloadJson,
          profile.createdAt || now,
          now
        )
      }
      this.db.exec('COMMIT;')
    } catch (err) {
      this.db.exec('ROLLBACK;')
      throw err
    }
  }

  public deleteProfile(id: string): void {
    this.stmtDeleteProfile?.run(id)
  }

  public close(): void {
    if (this.filePath !== ':shared:') {
      this.db.close()
    }
  }
}
