import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync, StatementSync } from 'node:sqlite'
import type { ScrapeRunLog } from '../../shared/dashboard-contract'
import type { LogCategory, LogEntry, LogLevel } from '../../shared/ipc-contract'

export interface TabActivityEntry {
  id?: number
  profileId: string
  projectId?: string
  linkId?: string
  url: string
  action: string
  durationMs?: number
  ts: string
}

export class LogSqliteStore {
  private readonly db: DatabaseSync
  private readonly filePath: string
  private initialized = false

  private stmtAppendCardLog?: StatementSync
  private stmtQueryCardLogsByProject?: StatementSync
  private stmtQueryRecentCardLogs?: StatementSync
  private stmtAppendTabActivity?: StatementSync
  private stmtQueryTabActivityByProfile?: StatementSync
  private stmtQueryTabActivityByProject?: StatementSync
  private stmtAppendSystemLog?: StatementSync
  private stmtQuerySystemLogs?: StatementSync
  private stmtCountCardLogs?: StatementSync
  private stmtCountTabLogs?: StatementSync
  private stmtCountSystemLogs?: StatementSync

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

      CREATE TABLE IF NOT EXISTS card_run_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        run_id TEXT NOT NULL,
        project_id TEXT NOT NULL,
        source_id TEXT,
        platform TEXT,
        status TEXT NOT NULL,
        trigger TEXT NOT NULL,
        channels_read INTEGER NOT NULL DEFAULT 0,
        messages_read INTEGER NOT NULL DEFAULT 0,
        new_messages INTEGER NOT NULL DEFAULT 0,
        duration_ms INTEGER NOT NULL DEFAULT 0,
        error TEXT,
        payload_json TEXT NOT NULL,
        ts TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_card_logs_proj_ts ON card_run_logs(project_id, ts DESC);
      CREATE INDEX IF NOT EXISTS idx_card_logs_ts ON card_run_logs(ts DESC);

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

      CREATE TABLE IF NOT EXISTS system_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        entry_id TEXT NOT NULL,
        level TEXT NOT NULL,
        category TEXT NOT NULL,
        message TEXT NOT NULL,
        project_id TEXT,
        card_name TEXT,
        meta_json TEXT,
        ts TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_sys_logs_cat_ts ON system_logs(category, ts DESC);
      CREATE INDEX IF NOT EXISTS idx_sys_logs_lvl_ts ON system_logs(level, ts DESC);
      CREATE INDEX IF NOT EXISTS idx_sys_logs_ts ON system_logs(ts DESC);
    `)

    this.initialized = true
  }

  private prepareStatements(): void {
    this.stmtAppendCardLog = this.db.prepare(`
      INSERT INTO card_run_logs (
        run_id, project_id, source_id, platform, status, trigger,
        channels_read, messages_read, new_messages, duration_ms, error,
        payload_json, ts
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    this.stmtQueryCardLogsByProject = this.db.prepare(
      'SELECT payload_json FROM card_run_logs WHERE project_id = ? ORDER BY ts DESC LIMIT ?'
    )

    this.stmtQueryRecentCardLogs = this.db.prepare(
      'SELECT payload_json FROM card_run_logs ORDER BY ts DESC LIMIT ?'
    )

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

    this.stmtAppendSystemLog = this.db.prepare(`
      INSERT INTO system_logs (entry_id, level, category, message, project_id, card_name, meta_json, ts)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)

    this.stmtQuerySystemLogs = this.db.prepare(
      'SELECT entry_id, level, category, message, project_id, card_name, meta_json, ts FROM system_logs ORDER BY ts DESC LIMIT ?'
    )

    this.stmtCountCardLogs = this.db.prepare('SELECT count(*) as count FROM card_run_logs')
    this.stmtCountTabLogs = this.db.prepare('SELECT count(*) as count FROM tab_activity_logs')
    this.stmtCountSystemLogs = this.db.prepare('SELECT count(*) as count FROM system_logs')
  }

  // --- Card Run Logs ---
  public appendCardRunLog(entry: ScrapeRunLog): void {
    const payloadJson = JSON.stringify(entry)
    this.stmtAppendCardLog?.run(
      entry.runId,
      entry.projectId,
      entry.sourceId || null,
      (entry.platform as string) || null,
      entry.status,
      entry.trigger,
      entry.channelsRead || 0,
      entry.messagesRead || 0,
      entry.newMessages || 0,
      entry.durationMs || 0,
      entry.error || null,
      payloadJson,
      entry.ts
    )
  }

  public queryCardRunLogs(projectId?: string, limit = 50): ScrapeRunLog[] {
    const rows = (
      projectId
        ? (this.stmtQueryCardLogsByProject?.all(projectId, limit) ?? [])
        : (this.stmtQueryRecentCardLogs?.all(limit) ?? [])
    ) as Array<{ payload_json: string }>

    const logs: ScrapeRunLog[] = []
    for (const row of rows) {
      try {
        logs.push(JSON.parse(row.payload_json) as ScrapeRunLog)
      } catch {
        // Skip malformed entries
      }
    }
    return logs
  }

  public cardLogsCount(): number {
    const row = this.stmtCountCardLogs?.get() as { count: number } | undefined
    return row?.count ?? 0
  }

  // --- Tab Activity Logs ---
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

  public tabLogsCount(): number {
    const row = this.stmtCountTabLogs?.get() as { count: number } | undefined
    return row?.count ?? 0
  }

  // --- System Logs ---
  public appendSystemLog(entry: LogEntry): void {
    const metaJson = entry.meta !== undefined ? JSON.stringify(entry.meta) : null
    this.stmtAppendSystemLog?.run(
      entry.id,
      entry.level,
      entry.category,
      entry.message,
      entry.projectId ?? null,
      entry.cardName ?? null,
      metaJson,
      entry.ts
    )
  }

  public querySystemLogs(options?: { category?: LogCategory; level?: LogLevel; limit?: number }): LogEntry[] {
    const limit = options?.limit ?? 100
    let rows: Array<Record<string, unknown>> = []

    if (options?.category && options?.level) {
      rows = this.db.prepare(
        'SELECT entry_id, level, category, message, project_id, card_name, meta_json, ts FROM system_logs WHERE category = ? AND level = ? ORDER BY ts DESC LIMIT ?'
      ).all(options.category, options.level, limit) as Array<Record<string, unknown>>
    } else if (options?.category) {
      rows = this.db.prepare(
        'SELECT entry_id, level, category, message, project_id, card_name, meta_json, ts FROM system_logs WHERE category = ? ORDER BY ts DESC LIMIT ?'
      ).all(options.category, limit) as Array<Record<string, unknown>>
    } else if (options?.level) {
      rows = this.db.prepare(
        'SELECT entry_id, level, category, message, project_id, card_name, meta_json, ts FROM system_logs WHERE level = ? ORDER BY ts DESC LIMIT ?'
      ).all(options.level, limit) as Array<Record<string, unknown>>
    } else {
      rows = (this.stmtQuerySystemLogs?.all(limit) ?? []) as Array<Record<string, unknown>>
    }

    return rows.map((r) => {
      let meta: unknown = undefined
      if (typeof r.meta_json === 'string') {
        try { meta = JSON.parse(r.meta_json) } catch { /* ignore */ }
      }
      return {
        id: String(r.entry_id),
        level: r.level as LogLevel,
        category: r.category as LogCategory,
        message: String(r.message),
        projectId: r.project_id ? String(r.project_id) : undefined,
        cardName: r.card_name ? String(r.card_name) : undefined,
        meta,
        ts: String(r.ts)
      }
    })
  }

  public systemLogsCount(): number {
    const row = this.stmtCountSystemLogs?.get() as { count: number } | undefined
    return row?.count ?? 0
  }

  public pruneSystemLogs(maxEntries = 50000, maxAgeDays = 7): number {
    const cutoffDate = new Date(Date.now() - maxAgeDays * 24 * 60 * 60 * 1000).toISOString()
    const deleteOld = this.db.prepare('DELETE FROM system_logs WHERE ts < ?')
    deleteOld.run(cutoffDate)

    const total = this.systemLogsCount()
    if (total > maxEntries) {
      const deleteExcess = this.db.prepare(`
        DELETE FROM system_logs WHERE id IN (
          SELECT id FROM system_logs ORDER BY ts ASC LIMIT ?
        )
      `)
      deleteExcess.run(total - maxEntries)
    }

    return this.systemLogsCount()
  }

  public close(): void {
    if (this.filePath !== ':shared:') {
      this.db.close()
    }
  }
}
