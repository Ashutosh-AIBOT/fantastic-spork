import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { buildReport, renderMarkdown } from './lib/scraping-report.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const ROUNDS_ROOT = join(ROOT, '.scratch/site-tests/rounds')
const REPORT_FILE = join(ROOT, 'docs/scraping/health-report.md')
const DB = join(homedir(), '.config/cosmic-dashboard/website-scrapers.db')

function runLive() {
  if (!existsSync(DB)) { console.error(`Database not found: ${DB}`); process.exit(1) }
  const db = new DatabaseSync(DB, { readOnly: true })
  const rows = db.prepare("select key, value from kv where key like 'runs/%'").all()
  db.close()
  const now = Date.now()
  let lastMin = 0; let daily24h = 0; let weekly7d = 0
  for (const r of rows) {
    try {
      const list = JSON.parse(r.value)
      const siteId = r.key.slice('runs/'.length, -'.json'.length)
      const isWeekly = !/^(jb-|ld-|tr-|cn-|es-|mk-)/.test(siteId)
      let hit24 = false; let hit7d = false
      for (const run of list) {
        if (now - run.at <= 60_000) lastMin++
        if (now - run.at <= 86_400_000) hit24 = true
        if (now - run.at <= 7 * 86_400_000) hit7d = true
      }
      if (!isWeekly && hit24) daily24h++
      if (isWeekly && hit7d) weekly7d++
    } catch { /* ignore */ }
  }
  console.log(`Live: reads/min=${lastMin} | daily_read_24h=${daily24h} | weekly_read_7d=${weekly7d}`)
}

function readCollectionRounds(col) {
  const dir = join(ROUNDS_ROOT, col)
  if (!existsSync(dir)) return {}
  const rounds = {}
  for (const f of readdirSync(dir)) {
    const m = /^round-(\d+)\.jsonl$/.exec(f)
    if (!m) continue
    rounds[Number(m[1])] = readFileSync(join(dir, f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
  }
  return rounds
}

if (process.argv.includes('--live')) {
  runLive()
} else {
  const col = process.argv[2]
  const cols = col && col !== '--all'
    ? [col]
    : existsSync(ROUNDS_ROOT) ? readdirSync(ROUNDS_ROOT).sort() : []
  if (cols.length === 0) { console.error('No collection rounds found.'); process.exit(1) }

  const existing = existsSync(REPORT_FILE) ? readFileSync(REPORT_FILE, 'utf8') : '# Scraping Health Report\n\n'
  let out = existing
  for (const c of cols) {
    const r = buildReport(readCollectionRounds(c))
    const section = renderMarkdown(c, r)
    const rx = new RegExp(`## ${c}[\\s\\S]*?(?=\\n## |$)`)
    if (rx.test(out)) out = out.replace(rx, section.trimEnd())
    else out = out.trimEnd() + '\n\n' + section
    console.log(`${c}: total=${r.total} reading=${r.reading} blocked=${r.blocked} empty=${r.empty} failed=${r.failed} stillFailing=${r.stillFailing.length}`)
  }
  mkdirSync(dirname(REPORT_FILE), { recursive: true })
  writeFileSync(REPORT_FILE, out.trimEnd() + '\n')
  console.log(`Wrote ${REPORT_FILE}`)
}
