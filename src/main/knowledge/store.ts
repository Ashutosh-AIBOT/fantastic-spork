import { DatabaseSync } from 'node:sqlite'
import { canonicalUrl, cleanText, fieldScoreOf, GATE_V, hashOf, metricNumber, publishedOf, sameStory, simhash, stripBoilerplate, validItem, wordsOf } from './gates'
import { migrate } from './schema'

/** What the scrapers hand over (the shape of their ScrapeItem). */
export interface InItem {
  title: string; url: string; publishedAt: string | null; snippet: string; sourceId: string; siteId: string; hash: string; fetchedAt: string
  author?: string; lang?: string; metric?: { label: string; value: string }; rank?: number; tag?: string
  first_seen_at?: number; last_seen_at?: number
  item_versions?: Array<{ v: number; fetched_at: number; content_hash: string; title: string; snippet: string }>
}
export interface InRun { at: number; outcome: string; items: number; newItems: number; durationMs: number; reason?: string }
export interface IngestResult { added: number; changed: number; same: number; dropped: number; stories: number }

const NOISE_REPEAT = 5
const STORY_WINDOW_MS = 4 * 86_400_000

/**
 * The knowledge catalog (plan v4 §D–§E): one SQLite file. Ingest runs the gates, keeps history (versions,
 * observations), joins stories across sites and scores importance with its reasons. The scrapers keep their own
 * store; this one gets a copy of every read (dual-write, §O).
 */
export class KnowledgeStore {
  readonly db: DatabaseSync
  /** Words of your Life Goal / 5 Stages / ways to earn / watch topics (Profile Home): an item about them matters more. */
  watchWords = new Set<string>()

  constructor(file: string, private readonly now: () => number = Date.now) {
    this.db = new DatabaseSync(file)
    migrate(this.db)
  }

  close(): void { this.db.close() }

  /** A counter that changes whenever data changes (summaries are cached against it). */
  dataVersion(): number { return Number((this.db.prepare("SELECT v FROM meta WHERE k = 'data_version'").get() as { v?: string } | undefined)?.v ?? 0) }
  private bump(): void { this.db.prepare("INSERT INTO meta (k, v) VALUES ('data_version', '1') ON CONFLICT(k) DO UPDATE SET v = CAST(v AS INTEGER) + 1").run() }

  private ensureSource(id: string, at: number): void {
    this.db.prepare('INSERT OR IGNORE INTO sources (id, kind, name, created_at) VALUES (?, ?, ?, ?)').run(id, 'site', id, at)
  }

  private log(itemId: number | null, source: string, gate: keyof typeof GATE_V, verdict: string, reason: string, at: number): void {
    this.db.prepare('INSERT INTO gate_log (item_id, source_id, gate, gate_v, verdict, reason, at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(itemId, source, gate, GATE_V[gate], verdict, reason, at)
  }

  /** G3 learned noise: a sentence a site repeats on many items is its boilerplate and is removed. */
  private denoise(source: string, snippet: string): string {
    const parts = snippet.split(/(?<=[.!?])\s+/).filter(Boolean)
    if (parts.length < 2) return snippet
    const keep: string[] = []
    for (const p of parts) {
      const h = hashOf(p.toLowerCase())
      this.db.prepare('INSERT INTO noise_lines (source_id, line_hash, line, seen) VALUES (?, ?, ?, 1) ON CONFLICT(source_id, line_hash) DO UPDATE SET seen = seen + 1').run(source, h, p.slice(0, 300))
      const seen = (this.db.prepare('SELECT seen FROM noise_lines WHERE source_id = ? AND line_hash = ?').get(source, h) as { seen: number }).seen
      if (seen < NOISE_REPEAT) keep.push(p)
    }
    return keep.join(' ')
  }

  /** G5 importance 0–100 with its reasons (recency is applied when searching, so stored scores stay stable). */
  importanceOf(i: { title: string; snippet: string; sourcesN: number; metricNum: number | null; rank: number | null; conf: string; sourceId?: string; tag?: string; url?: string }): { score: number; why: string[] } {
    let s = 50; const why: string[] = []
    if (i.sourcesN > 1) { const b = Math.min(24, (i.sourcesN - 1) * 8); s += b; why.push(`reported by ${i.sourcesN} sites (+${b})`) }
    if (i.metricNum && i.metricNum > 0) { const b = Math.min(15, Math.round(Math.log10(i.metricNum) * 3)); s += b; why.push(`metric ${Math.round(i.metricNum)} (+${b})`) }
    if (i.rank !== null && i.rank <= 10) { s += 10; why.push(`top ${i.rank} on its site (+10)`) }
    if (this.watchWords.size) {
      const hit = wordsOf(`${i.title} ${i.snippet}`).filter((w) => this.watchWords.has(w))
      if (hit.length) { const b = Math.min(20, hit.length * 8); s += b; why.push(`about your goals: ${[...new Set(hit)].slice(0, 4).join(', ')} (+${b})`) }
    }
    const fc = fieldScoreOf({ title: i.title, snippet: i.snippet, sourceId: i.sourceId, tag: i.tag, url: i.url, metricNum: i.metricNum, rank: i.rank, publishedConf: i.conf })
    if (fc.delta !== 0) { s += fc.delta; why.push(...fc.reasons) }
    if (i.snippet.length < 20 && !i.metricNum) { s -= 10; why.push('almost no text (−10)') }
    if (i.conf === 'fallback') { s -= 2; why.push('no date from the site (−2)') }
    return { score: Math.max(0, Math.min(100, s)), why }
  }

  private storyFor(itemId: number, title: string, source: string, at: number): number {
    const sh = simhash(title)
    const cands = this.db.prepare('SELECT id, simhash, title FROM stories WHERE last_seen_at >= ? ORDER BY last_seen_at DESC LIMIT 3000').all(at - STORY_WINDOW_MS) as Array<{ id: number; simhash: string; title: string }>
    const words = new Set(wordsOf(title))
    const hit = cands.find((c) => sameStory({ title, simhash: sh }, c, words))
    let id: number
    if (hit) {
      id = hit.id
      const fresh = this.db.prepare('INSERT OR IGNORE INTO story_sources (story_id, source_id, first_seen_at) VALUES (?, ?, ?)').run(id, source, at).changes > 0
      this.db.prepare(`UPDATE stories SET last_seen_at = MAX(last_seen_at, ?), items_n = items_n + 1${fresh ? ', sources_n = sources_n + 1' : ''} WHERE id = ?`).run(at, id)
    } else {
      id = Number(this.db.prepare('INSERT INTO stories (simhash, title, first_seen_at, last_seen_at) VALUES (?, ?, ?, ?)').run(sh, title, at, at).lastInsertRowid)
      this.db.prepare('INSERT INTO story_sources (story_id, source_id, first_seen_at) VALUES (?, ?, ?)').run(id, source, at)
    }
    this.db.prepare('UPDATE items SET story_id = ? WHERE id = ?').run(id, itemId)
    return id
  }

  /** Takes one site's read: gates, versions, observations, stories, importance. Idempotent (the same read twice changes nothing). */
  ingest(siteId: string, items: readonly InItem[]): IngestResult {
    const r: IngestResult = { added: 0, changed: 0, same: 0, dropped: 0, stories: 0 }
    if (!items.length) return r
    this.db.exec('BEGIN')
    try {
      for (const raw of items) {
        const seen = Date.parse(raw.fetchedAt); const at = Number.isFinite(seen) ? seen : this.now()
        const source = siteId || raw.siteId
        this.ensureSource(source, at)
        const valid = validItem(raw)
        if (!valid.ok) { this.log(null, source, 'G1', 'drop', valid.reason, at); r.dropped++; continue }
        const url = canonicalUrl(raw.url)!
        const title = cleanText(raw.title).slice(0, 500)
        const snippet = this.denoise(source, stripBoilerplate(cleanText(raw.snippet))).slice(0, 2000)
        const content = hashOf(`${title}\n${snippet}`)
        const pub = publishedOf(raw.publishedAt, at)
        const metricNum = metricNumber(raw.metric?.value)
        const old = this.db.prepare('SELECT id, versions, story_id FROM items WHERE source_id = ? AND (canonical_url = ? OR hash = ?) LIMIT 1').get(source, url, raw.hash) as { id: number; versions: number; story_id: number | null } | undefined
        let itemId: number
        if (old) {
          itemId = old.id
          const last = this.db.prepare('SELECT content_hash FROM item_versions WHERE item_id = ? ORDER BY v DESC LIMIT 1').get(itemId) as { content_hash: string } | undefined
          this.db.prepare('UPDATE items SET last_seen_at = MAX(last_seen_at, ?) WHERE id = ?').run(at, itemId)
          if (last?.content_hash !== content) {
            const v = old.versions + 1
            this.db.prepare('INSERT OR IGNORE INTO item_versions (item_id, v, fetched_at, content_hash, title, snippet) VALUES (?, ?, ?, ?, ?, ?)').run(itemId, v, at, content, title, snippet)
            this.db.prepare("INSERT INTO items_fts (items_fts, rowid, title, snippet) SELECT 'delete', id, title, snippet FROM items WHERE id = ?").run(itemId)
            this.db.prepare('UPDATE items SET title = ?, snippet = ?, versions = ? WHERE id = ?').run(title, snippet, v, itemId)
            this.db.prepare('INSERT INTO items_fts (rowid, title, snippet) VALUES (?, ?, ?)').run(itemId, title, snippet)
            this.log(itemId, source, 'G2', 'version', `changed on the site (version ${v})`, at); r.changed++
          } else r.same++
        } else {
          const firstSeen = raw.first_seen_at && Number.isFinite(raw.first_seen_at) ? Math.min(at, raw.first_seen_at) : at
          const lastSeen = raw.last_seen_at && Number.isFinite(raw.last_seen_at) ? Math.max(firstSeen, raw.last_seen_at) : at
          const vers = raw.item_versions?.length ? raw.item_versions : [{ v: 1, fetched_at: at, content_hash: content, title, snippet }]
          itemId = Number(this.db.prepare('INSERT INTO items (source_id, feed, hash, canonical_url, title, snippet, author, lang, tag, first_seen_at, last_seen_at, published_at, published_conf, versions) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            .run(source, raw.sourceId, raw.hash, url, title, snippet, raw.author ?? null, raw.lang ?? null, raw.tag ?? null, firstSeen, lastSeen, pub.at, pub.conf, vers.length).lastInsertRowid)
          for (const ver of vers) {
            this.db.prepare('INSERT OR IGNORE INTO item_versions (item_id, v, fetched_at, content_hash, title, snippet) VALUES (?, ?, ?, ?, ?, ?)').run(itemId, ver.v, ver.fetched_at, ver.content_hash, ver.title, ver.snippet)
          }
          this.db.prepare('INSERT INTO items_fts (rowid, title, snippet) VALUES (?, ?, ?)').run(itemId, title, snippet)
          this.storyFor(itemId, title, source, at); r.added++
        }
        if (raw.rank !== undefined || raw.metric) {
          const lastObs = this.db.prepare('SELECT rank, metric_value FROM observations WHERE item_id = ? ORDER BY at DESC LIMIT 1').get(itemId) as { rank: number | null; metric_value: string | null } | undefined
          if (!lastObs || lastObs.rank !== (raw.rank ?? null) || lastObs.metric_value !== (raw.metric?.value ?? null)) this.db.prepare('INSERT INTO observations (item_id, at, rank, metric_label, metric_value, metric_num) VALUES (?, ?, ?, ?, ?, ?)').run(itemId, at, raw.rank ?? null, raw.metric?.label ?? null, raw.metric?.value ?? null, metricNum)
        }
        const story = this.db.prepare('SELECT s.sources_n FROM items i JOIN stories s ON s.id = i.story_id WHERE i.id = ?').get(itemId) as { sources_n: number } | undefined
        const imp = this.importanceOf({ title, snippet, sourcesN: story?.sources_n ?? 1, metricNum, rank: raw.rank ?? null, conf: pub.conf, sourceId: source, tag: raw.tag, url })
        const state = imp.score < 30 ? 'flag' : 'keep'
        const prev = this.db.prepare('SELECT state FROM items WHERE id = ?').get(itemId) as { state: string }
        this.db.prepare("UPDATE items SET importance = ?, importance_why = ?, state = CASE WHEN state = 'archive' THEN state ELSE ? END WHERE id = ?").run(imp.score, imp.why.join('; '), state, itemId)
        if (prev.state !== state && prev.state !== 'archive') this.log(itemId, source, 'G5', state, imp.why.join('; ') || 'plain item', at)
      }
      r.stories = (this.db.prepare('SELECT COUNT(*) n FROM stories').get() as { n: number }).n
      if (r.added || r.changed) this.bump()
      this.db.exec('COMMIT')
    } catch (e) { this.db.exec('ROLLBACK'); throw e }
    return r
  }

  /** One scrape run (from the scrapers' own run record). */
  addRun(siteId: string, run: InRun): void {
    this.ensureSource(siteId, run.at)
    this.db.prepare('INSERT OR IGNORE INTO runs (source_id, at, outcome, items, new_items, ms, reason) VALUES (?, ?, ?, ?, ?, ?, ?)').run(siteId, run.at, run.outcome, run.items, run.newItems, run.durationMs, run.reason ?? null)
  }

  /** Feedback from you or an agent: useful raises, noise lowers (and flags) the item. */
  feedback(itemId: number, by: string, signal: 'useful' | 'noise'): void {
    const at = this.now()
    this.db.prepare('INSERT INTO feedback (target, target_id, by, signal, at) VALUES (?, ?, ?, ?, ?)').run('item', String(itemId), by, signal, at)
    this.db.prepare(`UPDATE items SET importance = MAX(0, MIN(100, importance ${signal === 'useful' ? '+ 15' : '- 25'})), state = CASE WHEN ? = 'noise' THEN 'flag' ELSE state END WHERE id = ?`).run(signal, itemId)
    this.log(itemId, String((this.db.prepare('SELECT source_id FROM items WHERE id = ?').get(itemId) as { source_id?: string } | undefined)?.source_id ?? ''), 'G5', signal === 'noise' ? 'flag' : 'keep', `${by} marked it ${signal}`, at)
    this.bump()
  }
}
