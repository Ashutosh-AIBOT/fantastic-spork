import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

/**
 * What the agents know and remember, in one small SQLite file (full-text search is built in): a document for each agent that says what it is and what is under it (the retrieval that
 * picks the agents a question is about), the counts of each agent day by day, and the trace of every answer (who was asked what and what they said).
 */
export interface AgentRef { scope: string; id: string }
export interface TraceRow { n: number; at: number; scope: string; id: string; question: string; answer: string }
const STOP = new Set('the and for with what who how are was were this that from about have has all any can you please tell give show new now today latest news many much does did get got and why when where which would could should'.split(' '))
export const terms = (q: string): string[] => [...new Set(q.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w)))]

export class AgentMemory {
  private readonly db: DatabaseSync
  constructor(file: string) {
    if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
    this.db = new DatabaseSync(file)
    this.db.exec(`PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS docs (scope TEXT NOT NULL, id TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (scope, id));
      CREATE VIRTUAL TABLE IF NOT EXISTS docs_fts USING fts5(text, scope UNINDEXED, id UNINDEXED, tokenize = 'porter unicode61');
      CREATE TABLE IF NOT EXISTS stats (day TEXT NOT NULL, scope TEXT NOT NULL, id TEXT NOT NULL, json TEXT NOT NULL, PRIMARY KEY (day, scope, id));
      CREATE TABLE IF NOT EXISTS traces (n INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, scope TEXT NOT NULL, id TEXT NOT NULL, question TEXT NOT NULL, answer TEXT NOT NULL, json TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS codes (scope TEXT NOT NULL, id TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (scope, id));
      CREATE INDEX IF NOT EXISTS traces_by_agent ON traces (scope, id, n);`)
  }
  /** Stores what an agent knows about itself; the same text again changes nothing. */
  put(scope: string, id: string, text: string, now = Date.now()): void {
    const old = this.db.prepare('SELECT text FROM docs WHERE scope = ? AND id = ?').get(scope, id) as { text: string } | undefined
    if (old?.text === text) return
    this.db.prepare('INSERT INTO docs (scope, id, text, at) VALUES (?, ?, ?, ?) ON CONFLICT(scope, id) DO UPDATE SET text = excluded.text, at = excluded.at').run(scope, id, text, now)
    this.db.prepare('DELETE FROM docs_fts WHERE scope = ? AND id = ?').run(scope, id)
    this.db.prepare('INSERT INTO docs_fts (text, scope, id) VALUES (?, ?, ?)').run(text, scope, id)
  }
  get(scope: string, id: string): string { return (this.db.prepare('SELECT text FROM docs WHERE scope = ? AND id = ?').get(scope, id) as { text: string } | undefined)?.text ?? '' }
  /** The agents among `among` whose knowledge matches the question, best first (BM25); agents that match nothing are not returned. `drop`: words not to search for. */
  rank(among: readonly AgentRef[], question: string, drop: readonly string[] = []): Array<AgentRef & { score: number }> {
    const skip = new Set(drop); const t = terms(question).filter((w) => !skip.has(w));
    // words that only name the asking agent itself ("india" asked of India) say nothing about which child to ask
    if (t.length === 0 || among.length === 0) return []
    const match = t.map((w) => `"${w.replace(/"/g, '')}"`).join(' OR ')
    const want = new Set(among.map((a) => `${a.scope}|${a.id}`)); const out: Array<AgentRef & { score: number }> = []
    for (const r of this.db.prepare('SELECT scope, id, bm25(docs_fts) AS r FROM docs_fts WHERE docs_fts MATCH ? ORDER BY r LIMIT 500').all(match) as Array<{ scope: string; id: string; r: number }>) if (want.has(`${r.scope}|${r.id}`)) out.push({ scope: r.scope, id: r.id, score: Math.round(-r.r * 1000) / 1000 })
    return out
  }
  /** The number of an agent among the agents of its level: given the first time it is seen, from 1 up, and never changed or reused (a new workspace is the next number). */
  number(scope: string, id: string): number {
    const old = this.db.prepare('SELECT n FROM codes WHERE scope = ? AND id = ?').get(scope, id) as { n: number } | undefined; if (old) return old.n
    const next = ((this.db.prepare('SELECT MAX(n) AS m FROM codes WHERE scope = ?').get(scope) as { m: number | null }).m ?? 0) + 1
    this.db.prepare('INSERT INTO codes (scope, id, n) VALUES (?, ?, ?)').run(scope, id, next); return next
  }
  /** One count record for the agent today (the last one of the day stays). */
  stat(scope: string, id: string, data: Record<string, number>, day = ((d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)(new Date())): void {
    this.db.prepare('INSERT INTO stats (day, scope, id, json) VALUES (?, ?, ?, ?) ON CONFLICT(day, scope, id) DO UPDATE SET json = excluded.json').run(day, scope, id, JSON.stringify(data))
  }
  history(scope: string, id: string, days = 14): Array<Record<string, number | string>> {
    return (this.db.prepare('SELECT day, json FROM stats WHERE scope = ? AND id = ? ORDER BY day DESC LIMIT ?').all(scope, id, days) as Array<{ day: string; json: string }>).reverse().map((r) => ({ day: r.day, ...(JSON.parse(r.json) as Record<string, number>) } as Record<string, number | string>))
  }
  saveTrace(scope: string, id: string, question: string, answer: string, detail: unknown, now = Date.now()): number {
    return Number(this.db.prepare('INSERT INTO traces (at, scope, id, question, answer, json) VALUES (?, ?, ?, ?, ?, ?)').run(now, scope, id, question, answer, JSON.stringify(detail)).lastInsertRowid)
  }
  traces(scope: string, id: string, limit = 30): TraceRow[] {
    return this.db.prepare('SELECT n, at, scope, id, question, substr(answer, 1, 240) AS answer FROM traces WHERE scope = ? AND id = ? ORDER BY n DESC LIMIT ?').all(scope, id, limit) as unknown as TraceRow[]
  }
  trace(n: number): { row: TraceRow; detail: unknown } | null {
    const r = this.db.prepare('SELECT n, at, scope, id, question, answer, json FROM traces WHERE n = ?').get(n) as (TraceRow & { json: string }) | undefined
    return r ? { row: { n: r.n, at: r.at, scope: r.scope, id: r.id, question: r.question, answer: r.answer }, detail: JSON.parse(r.json) } : null
  }
  /** Keeps the last `keep` traces. */
  prune(keep = 2000): void { this.db.prepare('DELETE FROM traces WHERE n <= (SELECT COALESCE(MAX(n), 0) - ? FROM traces)').run(keep) }
  close(): void { this.db.close() }
}
