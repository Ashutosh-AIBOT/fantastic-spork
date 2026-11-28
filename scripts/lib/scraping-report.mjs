const isReading = (r) => (r.health === 'healthy' || r.health === 'degraded') && Number(r.count) > 0
const isNetErr = (r) => /network error|timeout|fetch failed|temporarily unavailable|abort/i.test(r.reason ?? '')

function normalizeReason(reason) {
  const s = String(reason || '').trim()
  if (!s) return 'unknown'
  if (/robots\.txt/i.test(s) && /unavailable/i.test(s)) return 'robots.txt unavailable'
  return s
}

/** Builds a summary report across multi-round test rows (keyed by round number). */
export function buildReport(rounds) {
  const nums = Object.keys(rounds).map(Number).filter((n) => !Number.isNaN(n)).sort((a, b) => a - b)
  const latestById = new Map()
  const everRead = new Set()

  for (const n of nums) {
    for (const row of rounds[n] ?? []) {
      latestById.set(row.id, row)
      if (isReading(row)) everRead.add(row.id)
    }
  }

  let reading = 0; let blocked = 0; let empty = 0; let failed = 0
  const byReason = {}
  const stillFailing = []

  for (const [id, r] of latestById) {
    if (!everRead.has(id)) stillFailing.push(id)
    if (isReading(r)) {
      reading++
      continue
    }
    if (r.health === 'blocked') blocked++
    else if (r.health === 'degraded' && !isNetErr(r)) empty++
    else failed++
    const key = normalizeReason(r.reason)
    byReason[key] = (byReason[key] ?? 0) + 1
  }

  stillFailing.sort()
  return { total: latestById.size, reading, blocked, empty, failed, byReason, stillFailing }
}

/** Returns ids whose last recorded round read >= 1 item with healthy/degraded health. */
export function buildPassList(rounds) {
  const nums = Object.keys(rounds).map(Number).filter((n) => !Number.isNaN(n)).sort((a, b) => a - b)
  const latestById = new Map()
  for (const n of nums) {
    for (const row of rounds[n] ?? []) latestById.set(row.id, row)
  }
  const pass = []
  for (const [id, r] of latestById) {
    if (isReading(r)) pass.push(id)
  }
  return pass
}

/** Renders a collection health report section in Markdown. */
export function renderMarkdown(collection, r) {
  const lines = [
    `## ${collection}`,
    '',
    `- **Total:** ${r.total}`,
    `- **Reading:** ${r.reading}`,
    `- **Blocked:** ${r.blocked}`,
    `- **Empty:** ${r.empty}`,
    `- **Failed:** ${r.failed}`,
    `- **Still failing (all rounds):** ${r.stillFailing.length}`,
    '',
    '| Reason | Count |',
    '|---|---:|',
    ...Object.entries(r.byReason).sort((a, b) => b[1] - a[1]).map(([k, v]) => `| ${k.replace(/\|/g, '\\|')} | ${v} |`),
    ''
  ]
  if (r.stillFailing.length) {
    lines.push('### Still failing IDs', '', ...r.stillFailing.map((id) => `- \`${id}\``), '')
  }
  return lines.join('\n')
}
