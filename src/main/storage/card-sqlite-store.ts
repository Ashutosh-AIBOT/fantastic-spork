import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import type { DashboardProject } from '../../shared/dashboard-contract'
import { loadHardcodedCards } from '../cards-data'

export class CardSqliteStore {
  private readonly db: DatabaseSync
  private readonly filePath: string
  private initialized = false

  constructor(filePath: string) {
    this.filePath = filePath
    if (filePath !== ':memory:') {
      mkdirSync(dirname(filePath), { recursive: true })
    }
    this.db = new DatabaseSync(filePath)
    this.initSchema()
  }

  private initSchema(): void {
    if (this.initialized) return

    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;

      CREATE TABLE IF NOT EXISTS cards (
        id TEXT PRIMARY KEY,
        card_type TEXT NOT NULL,
        profile_id TEXT,
        company_id TEXT,
        name TEXT NOT NULL,
        client_name TEXT,
        team_id TEXT,
        team_name TEXT,
        session_scheme TEXT,
        system_flag INTEGER NOT NULL DEFAULT 0,
        payload_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_cards_profile_id ON cards(profile_id);
      CREATE INDEX IF NOT EXISTS idx_cards_card_type ON cards(card_type);
      CREATE INDEX IF NOT EXISTS idx_cards_company_id ON cards(company_id);
      CREATE INDEX IF NOT EXISTS idx_cards_system_flag ON cards(system_flag);
    `)

    this.initialized = true
    this.ensureSeeded()
  }

  /**
   * If the database is empty (e.g. freshly created or deleted),
   * automatically restore all 7,222 cards from the hardcoded backup files.
   */
  public ensureSeeded(): void {
    const row = this.db.prepare('SELECT COUNT(*) AS total FROM cards').get() as { total: number } | undefined
    const count = row?.total ?? 0
    if (count === 0) {
      this.upsertCardsBatch(loadHardcodedCards())
    }
  }

  /** Force restore from backup (useful in recovery scenarios). */
  public restoreFromBackup(): void {
    this.upsertCardsBatch(loadHardcodedCards())
  }

  public getCard(id: string): DashboardProject | null {
    const row = this.db.prepare('SELECT payload_json FROM cards WHERE id = ?').get(id) as { payload_json: string } | undefined
    if (!row?.payload_json) return null
    try {
      return JSON.parse(row.payload_json) as DashboardProject
    } catch {
      return null
    }
  }

  public listCards(): DashboardProject[] {
    const rows = this.db.prepare('SELECT payload_json FROM cards ORDER BY rowid ASC').all() as Array<{ payload_json: string }>
    const result: DashboardProject[] = []
    for (const r of rows) {
      try {
        result.push(JSON.parse(r.payload_json) as DashboardProject)
      } catch {
        /* skip invalid payload */
      }
    }
    return result
  }

  public listCardsByProfile(profileId: string): DashboardProject[] {
    const rows = this.db.prepare('SELECT payload_json FROM cards WHERE profile_id = ? ORDER BY rowid ASC').all(profileId) as Array<{ payload_json: string }>
    const result: DashboardProject[] = []
    for (const r of rows) {
      try {
        result.push(JSON.parse(r.payload_json) as DashboardProject)
      } catch {
        /* skip invalid payload */
      }
    }
    return result
  }

  public listCardsByCompany(companyId: string): DashboardProject[] {
    const rows = this.db.prepare('SELECT payload_json FROM cards WHERE company_id = ? ORDER BY rowid ASC').all(companyId) as Array<{ payload_json: string }>
    const result: DashboardProject[] = []
    for (const r of rows) {
      try {
        result.push(JSON.parse(r.payload_json) as DashboardProject)
      } catch {
        /* skip invalid payload */
      }
    }
    return result
  }

  public upsertCard(card: DashboardProject): void {
    const now = new Date().toISOString()
    const stmt = this.db.prepare(`
      INSERT INTO cards (
        id, card_type, profile_id, company_id, name, client_name,
        team_id, team_name, session_scheme, system_flag,
        payload_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        card_type = excluded.card_type,
        profile_id = excluded.profile_id,
        company_id = excluded.company_id,
        name = excluded.name,
        client_name = excluded.client_name,
        team_id = excluded.team_id,
        team_name = excluded.team_name,
        session_scheme = excluded.session_scheme,
        system_flag = excluded.system_flag,
        payload_json = excluded.payload_json,
        updated_at = excluded.updated_at
    `)

    stmt.run(
      card.id,
      card.cardType || 'freelance',
      card.profileId ?? null,
      card.companyId ?? null,
      card.name,
      card.clientName ?? null,
      card.teamId ?? null,
      card.teamName ?? null,
      card.sessionScheme ?? null,
      card.system ? 1 : 0,
      JSON.stringify(card),
      card.createdAt || now,
      now
    )
  }

  public upsertCardsBatch(cards: readonly DashboardProject[]): void {
    if (cards.length === 0) return
    const now = new Date().toISOString()
    const stmt = this.db.prepare(`
      INSERT INTO cards (
        id, card_type, profile_id, company_id, name, client_name,
        team_id, team_name, session_scheme, system_flag,
        payload_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        card_type = excluded.card_type,
        profile_id = excluded.profile_id,
        company_id = excluded.company_id,
        name = excluded.name,
        client_name = excluded.client_name,
        team_id = excluded.team_id,
        team_name = excluded.team_name,
        session_scheme = excluded.session_scheme,
        system_flag = excluded.system_flag,
        payload_json = excluded.payload_json,
        updated_at = excluded.updated_at
    `)

    this.db.exec('BEGIN TRANSACTION')
    try {
      for (const card of cards) {
        stmt.run(
          card.id,
          card.cardType || 'freelance',
          card.profileId ?? null,
          card.companyId ?? null,
          card.name,
          card.clientName ?? null,
          card.teamId ?? null,
          card.teamName ?? null,
          card.sessionScheme ?? null,
          card.system ? 1 : 0,
          JSON.stringify(card),
          card.createdAt || now,
          now
        )
      }
      this.db.exec('COMMIT')
    } catch (err) {
      this.db.exec('ROLLBACK')
      throw err
    }
  }

  public deleteCard(id: string): boolean {
    const info = this.db.prepare('DELETE FROM cards WHERE id = ?').run(id) as { changes: number }
    return (info.changes ?? 0) > 0
  }

  public getDbPath(): string {
    return this.filePath
  }

  public getDatabase(): DatabaseSync {
    return this.db
  }

  public count(): number {
    const row = this.db.prepare('SELECT COUNT(*) AS total FROM cards').get() as { total: number } | undefined
    return row?.total ?? 0
  }

  public close(): void {
    this.db.close()
  }
}
