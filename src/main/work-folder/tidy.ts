import { existsSync, mkdirSync, readdirSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { writeTag } from './layout'

const REPORT = /^scan-report-[\w.-]+\.txt$/

/** The loose security scan reports on the Desktop (W-3). Nothing else is ever listed or moved. */
export function desktopReports(desktop: string): string[] {
  try { return readdirSync(desktop).filter((n) => REPORT.test(n)).sort() } catch { return [] }
}

/** Moves the named reports (only scan-report-*.txt that are really on the Desktop) to 60-reports/scans, after the person said yes. */
export function moveReports(desktop: string, root: string, names: readonly string[]): string[] {
  const allowed = new Set(desktopReports(desktop))
  const dir = join(root, '60-reports', 'scans'); mkdirSync(dir, { recursive: true, mode: 0o700 })
  const moved: string[] = []
  for (const n of names) {
    if (!allowed.has(n) || existsSync(join(dir, n))) continue
    renameSync(join(desktop, n), join(dir, n)); moved.push(n)
  }
  return moved
}

const safeName = (s: string): string => s.replace(/[^\w.-]+/g, '_').slice(0, 80)

/** A summary as Markdown in 30-summaries/<YYYY>/<MM>/<level>-<kind>-<period>.md (S-4 export), with its tag. */
export function exportSummary(root: string, s: { node: string; kind: string; period: string; start: string; text: string; builtAt: number; by: string | null; cites?: unknown }, name: string): string {
  const [y, m] = s.start.split('-')
  const dir = join(root, '30-summaries', y ?? 'unknown', m ?? '00'); mkdirSync(dir, { recursive: true, mode: 0o700 })
  const file = join(dir, `${safeName(s.node)}-${s.kind}-${s.period}-${s.start}.md`)
  const cites = Array.isArray(s.cites) ? (s.cites as Array<{ n?: number; title?: string; url?: string; source?: string }>).filter((c) => c && typeof c === 'object' && c.url) : []
  const md = `# ${name} — ${s.kind === 'foryou' ? 'For you' : s.kind === 'story' ? 'Story' : 'Numbers'} (${s.period} ${s.start})\n\n${s.text}\n\n${cites.length ? `## Sources\n\n${cites.map((c) => `${c.n}. [${c.title}](${c.url}) · ${c.source}`).join('\n')}\n\n` : ''}_Built ${new Date(s.builtAt).toISOString()} by ${s.by === 'ai' ? 'the AI' : 'counting'}._\n`
  atomicWriteFileSync(file, md, { mode: 0o600 })
  writeTag(file, { what: `${s.kind} summary of ${name}`, from: `knowledge store (${s.node})`, when: new Date(s.builtAt).toISOString(), why: 'daily summary export', card: s.node })
  return file
}

/** Collected items of a level for one month as JSON in 20-collected/<level>/<YYYY-MM>.json, with its tag. */
export function exportCollected(root: string, node: string, month: string, items: unknown[]): string {
  const dir = join(root, '20-collected', safeName(node)); mkdirSync(dir, { recursive: true, mode: 0o700 })
  const file = join(dir, `${safeName(month)}.json`)
  atomicWriteFileSync(file, JSON.stringify(items, null, 2), { mode: 0o600 })
  writeTag(file, { what: `${items.length} collected items of ${node} for ${month}`, from: `knowledge store (${node})`, when: new Date().toISOString(), why: 'export', card: node })
  return file
}
