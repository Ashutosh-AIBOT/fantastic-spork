import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync, StatementSync } from 'node:sqlite'

export interface TabActivityEntry {
  id?: number
  profileId: string
  projectId?: string
  linkId?: string
  url: string
  action: string
  durationMs?: number
  ts?: string
}

export class TabSqliteStore {
  private readonly db: DatabaseSync
  private readonly filePath: string
  private initialized = false

  private stmtAppendTabActivity?: StatementSync
  private stmtQueryTabActivityByProfile?: StatementSync
  private stmtQueryTabActivityByProject?: StatementSync
  private stmtCountTabLogs?: StatementSync

  constructor(filePathOrDb: string | DatabaseSync) {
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
  }

  private initSchema(): void {
    if (this.initialized) return

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS tab_activity_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        profile_id TEXT NOT NULL,
        project_id TEXT,
        link_id TEXT,
        url TEXT NOT NULL,
        action TEXT NOT NULL,
        duration_ms INTEGER,
        ts TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_tab_logs_prof_ts ON tab_activity_logs(profile_id, ts DESC);
      CREATE INDEX IF NOT EXISTS idx_tab_logs_proj_ts ON tab_activity_logs(project_id, ts DESC);
    `)

    this.initialized = true
  }

  private prepareStatements(): void {
    this.stmtAppendTabActivity = this.db.prepare(`
      INSERT INTO tab_activity_logs (profile_id, project_id, link_id, url, action, duration_ms, ts)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)

    this.stmtQueryTabActivityByProfile = this.db.prepare(
      'SELECT id, profile_id, project_id, link_id, url, action, duration_ms, ts FROM tab_activity_logs WHERE profile_id = ? ORDER BY ts DESC LIMIT ?'
    )

    this.stmtQueryTabActivityByProject = this.db.prepare(
      'SELECT id, profile_id, project_id, link_id, url, action, duration_ms, ts FROM tab_activity_logs WHERE project_id = ? ORDER BY ts DESC LIMIT ?'
    )

    this.stmtCountTabLogs = this.db.prepare('SELECT count(*) as count FROM tab_activity_logs')
  }

  public appendTabActivity(entry: Omit<TabActivityEntry, 'id'>): void {
    const ts = entry.ts || new Date().toISOString()
    this.stmtAppendTabActivity?.run(
      entry.profileId,
      entry.projectId ?? null,
      entry.linkId ?? null,
      entry.url,
      entry.action,
      entry.durationMs ?? null,
      ts
    )
  }

  public queryTabActivity(options?: { profileId?: string; projectId?: string; limit?: number }): TabActivityEntry[] {
    const limit = options?.limit ?? 50
    let rows: Array<Record<string, unknown>> = []

    if (options?.profileId) {
      rows = (this.stmtQueryTabActivityByProfile?.all(options.profileId, limit) ?? []) as Array<Record<string, unknown>>
    } else if (options?.projectId) {
      rows = (this.stmtQueryTabActivityByProject?.all(options.projectId, limit) ?? []) as Array<Record<string, unknown>>
    } else {
      rows = (this.db.prepare('SELECT id, profile_id, project_id, link_id, url, action, duration_ms, ts FROM tab_activity_logs ORDER BY ts DESC LIMIT ?').all(limit) ?? []) as Array<Record<string, unknown>>
    }

    return rows.map((r) => ({
      id: Number(r.id),
      profileId: String(r.profile_id),
      projectId: r.project_id ? String(r.project_id) : undefined,
      linkId: r.link_id ? String(r.link_id) : undefined,
      url: String(r.url),
      action: String(r.action),
      durationMs: typeof r.duration_ms === 'number' ? r.duration_ms : undefined,
      ts: String(r.ts)
    }))
  }

  public count(): number {
    const row = this.stmtCountTabLogs?.get() as { count: number } | undefined
    return row?.count ?? 0
  }

  public close(): void {
    if (this.filePath !== ':shared:') {
      this.db.close()
    }
  }
}
