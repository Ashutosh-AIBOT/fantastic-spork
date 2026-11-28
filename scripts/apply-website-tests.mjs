// Turns the results of scripts/test-all-websites.mjs (rounds or results.jsonl) into the app's on/off list.
import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'
import { buildPassList } from './lib/scraping-report.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const ROUNDS_ROOT = join(ROOT, '.scratch/site-tests/rounds')
const RES = join(ROOT, '.scratch/site-tests/results.jsonl')
const DB = join(homedir(), '.config/cosmic-dashboard/website-scrapers.db')

function loadPassIds() {
  if (existsSync(ROUNDS_ROOT)) {
    const pass = new Set()
    let hasRounds = false
    for (const col of readdirSync(ROUNDS_ROOT)) {
      const dir = join(ROUNDS_ROOT, col)
      const rounds = {}
      for (const f of readdirSync(dir)) {
        const m = /^round-(\d+)\.jsonl$/.exec(f)
        if (!m) continue
        hasRounds = true
        rounds[Number(m[1])] = readFileSync(join(dir, f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
      }
      for (const id of buildPassList(rounds)) pass.add(id)
    }
    if (hasRounds) return [...pass]
  }
  if (!existsSync(RES)) return []
  const rows = new Map()
  for (const l of readFileSync(RES, 'utf8').split('\n').filter(Boolean)) {
    const r = JSON.parse(l); rows.set(r.id, r)
  }
  return buildPassList({ 1: [...rows.values()] })
}

const passIds = loadPassIds()
console.log(`pass list: ${passIds.length} websites`)

if (process.argv.includes('--really')) {
  if (!existsSync(DB)) { console.error('No list found at ' + DB); process.exit(1) }
  try { execSync('pgrep -f "Cosmic-Browser/node_modules/electron/dist/electron"', { stdio: 'ignore' }); console.error('Close the Cosmic app first (it keeps the list in memory and would write it back).'); process.exit(1) } catch { /* not running: good */ }
  copyFileSync(DB, DB + '.before-apply')
  const db = new DatabaseSync(DB)
  const row = db.prepare("select value from kv where key = 'scope.json'").get()
  const scope = row ? JSON.parse(row.value) : { overrides: {}, paused: false, schedules: {} }
  let added = 0
  for (const id of passIds) if (scope.overrides['s:' + id] !== 'on') { scope.overrides['s:' + id] = 'on'; added++ }
  db.prepare("insert into kv (key, value) values ('scope.json', ?) on conflict(key) do update set value = excluded.value").run(JSON.stringify(scope))
  db.close()
  console.log(`switched ON ${added} more websites (${Object.keys(scope.overrides).length} on in all). Backup: ${DB}.before-apply.`)
}
