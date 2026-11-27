import type { DatabaseSync } from 'node:sqlite'
import { VECTOR_MIGRATION } from './vectors'

/**
 * The knowledge store (plan v4 §D): everything scraped, with real history and two time axes. Event time = when the
 * site says it happened (`published_at` + how sure: site / fallback); system time = when we saw it (`first_seen_at`,
 * `last_seen_at`, versions' `fetched_at`). All times are epoch ms UTC. History is append-only: a changed page adds a
 * version, it never rewrites the old one. Migrations are numbered and only ever added.
 */
export const MIGRATIONS: ReadonlyArray<string> = [
  // 1 — catalog, history, stories, runs, gates, summaries, keyword index
  `
  CREATE TABLE IF NOT EXISTS sources (id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'site', name TEXT, privacy TEXT NOT NULL DEFAULT 'public', trust REAL NOT NULL DEFAULT 0.5, created_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY, source_id TEXT NOT NULL, feed TEXT, hash TEXT, canonical_url TEXT NOT NULL, title TEXT NOT NULL, snippet TEXT NOT NULL DEFAULT '',
    author TEXT, lang TEXT, tag TEXT, story_id INTEGER, state TEXT NOT NULL DEFAULT 'keep', importance REAL NOT NULL DEFAULT 50, importance_why TEXT,
    first_seen_at INTEGER NOT NULL, last_seen_at INTEGER NOT NULL, published_at INTEGER, published_conf TEXT NOT NULL DEFAULT 'fallback', versions INTEGER NOT NULL DEFAULT 1,
    UNIQUE(source_id, canonical_url)
  );
  CREATE INDEX IF NOT EXISTS items_src_seen ON items(source_id, first_seen_at);
  CREATE INDEX IF NOT EXISTS items_seen ON items(first_seen_at);
  CREATE INDEX IF NOT EXISTS items_pub ON items(published_at);
  CREATE INDEX IF NOT EXISTS items_story ON items(story_id);
  CREATE INDEX IF NOT EXISTS items_hash ON items(source_id, hash);
  CREATE TABLE IF NOT EXISTS item_versions (item_id INTEGER NOT NULL, v INTEGER NOT NULL, fetched_at INTEGER NOT NULL, content_hash TEXT NOT NULL, title TEXT NOT NULL, snippet TEXT NOT NULL, PRIMARY KEY(item_id, v));
  CREATE TABLE IF NOT EXISTS observations (item_id INTEGER NOT NULL, at INTEGER NOT NULL, rank INTEGER, metric_label TEXT, metric_value TEXT, metric_num REAL);
  CREATE INDEX IF NOT EXISTS obs_item ON observations(item_id, at);
  CREATE TABLE IF NOT EXISTS stories (id INTEGER PRIMARY KEY, simhash TEXT NOT NULL, title TEXT NOT NULL, first_seen_at INTEGER NOT NULL, last_seen_at INTEGER NOT NULL, sources_n INTEGER NOT NULL DEFAULT 1, items_n INTEGER NOT NULL DEFAULT 1);
  CREATE INDEX IF NOT EXISTS stories_seen ON stories(last_seen_at);
  CREATE TABLE IF NOT EXISTS story_sources (story_id INTEGER NOT NULL, source_id TEXT NOT NULL, first_seen_at INTEGER NOT NULL, PRIMARY KEY(story_id, source_id));
  CREATE TABLE IF NOT EXISTS runs (source_id TEXT NOT NULL, at INTEGER NOT NULL, outcome TEXT NOT NULL, items INTEGER NOT NULL DEFAULT 0, new_items INTEGER NOT NULL DEFAULT 0, ms INTEGER NOT NULL DEFAULT 0, reason TEXT, PRIMARY KEY(source_id, at));
  CREATE TABLE IF NOT EXISTS gate_log (item_id INTEGER, source_id TEXT, gate TEXT NOT NULL, gate_v INTEGER NOT NULL, verdict TEXT NOT NULL, reason TEXT, at INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS gate_log_at ON gate_log(at);
  CREATE TABLE IF NOT EXISTS noise_lines (source_id TEXT NOT NULL, line_hash TEXT NOT NULL, line TEXT NOT NULL, seen INTEGER NOT NULL DEFAULT 1, PRIMARY KEY(source_id, line_hash));
  CREATE TABLE IF NOT EXISTS feedback (target TEXT NOT NULL, target_id TEXT NOT NULL, by TEXT NOT NULL, signal TEXT NOT NULL, at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS summaries (id INTEGER PRIMARY KEY, node TEXT NOT NULL, kind TEXT NOT NULL, period TEXT NOT NULL, start TEXT NOT NULL, data_version INTEGER NOT NULL, text TEXT NOT NULL, stats_json TEXT, cites_json TEXT, built_at INTEGER NOT NULL, by TEXT);
  CREATE INDEX IF NOT EXISTS summaries_node ON summaries(node, kind, period, start, built_at);
  CREATE VIRTUAL TABLE IF NOT EXISTS items_fts USING fts5(title, snippet, content='items', content_rowid='id', tokenize='porter unicode61');
  `,
  // 2 — archive stubs (plan v4 §U): what was moved to the encrypted archive, so search still knows it exists
  `
  CREATE TABLE IF NOT EXISTS archived (item_id INTEGER PRIMARY KEY, pack_id TEXT NOT NULL, repo TEXT NOT NULL, archived_at INTEGER NOT NULL, restored_at INTEGER);
  CREATE TABLE IF NOT EXISTS archive_packs (id TEXT PRIMARY KEY, source_id TEXT NOT NULL, month TEXT NOT NULL, kind TEXT NOT NULL, items INTEGER NOT NULL, bytes INTEGER NOT NULL, repo TEXT, uploaded_at INTEGER, verified_at INTEGER, removed_local_at INTEGER, created_at INTEGER NOT NULL);
  `,
  // 3 — vectors for meaning-based search (plan v4 §G, K-5)
  VECTOR_MIGRATION
]

/** Runs the migrations not yet applied (each in a transaction) and returns the schema version. */
export function migrate(db: DatabaseSync): number {
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;')
  db.exec('CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)')
  const row = db.prepare("SELECT v FROM meta WHERE k = 'schema'").get() as { v?: string } | undefined
  let v = Number(row?.v ?? 0)
  for (; v < MIGRATIONS.length; v += 1) {
    db.exec('BEGIN')
    try {
      db.exec(MIGRATIONS[v]!)
      db.prepare("INSERT INTO meta (k, v) VALUES ('schema', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").run(String(v + 1))
      db.exec('COMMIT')
    } catch (e) { db.exec('ROLLBACK'); throw e }
  }
  return v
}
