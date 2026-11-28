import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../../storage/atomic-write'
import { parseConnectorDefinition, type ConnectorEntry } from '../catalogs/connectors'
import type { Toolbox } from '../index'
import { runChecks, type ChecksDeps } from './checks'
import { current, promote, rollback } from './promote'
import { pullRepo } from './pull'
import { buildReview } from './review'
import type { CheckReport, RepoName, RepoSpec, ReviewCard } from './types'

export const REPOS: readonly RepoSpec[] = [
  { name: 'open-connector', url: 'https://github.com/oomol-lab/open-connector' },
  { name: 'public-apis', url: 'https://github.com/public-apis/public-apis' },
  { name: 'awesome-mcp-servers', url: 'https://github.com/punkpeye/awesome-mcp-servers' }
]
export interface UpdateState { name: RepoName; sha: string; dir: string; checkedAt: number; report: CheckReport; review: ReviewCard; status: 'checked' | 'in-use' | 'refused'; inUseSha?: string; error?: string }
export interface UpdaterDeps {
  quarantineDir: string; liveDir: string; dataDir: string
  git: (args: string[], cwd?: string) => Promise<string>
  scan: ChecksDeps['scan']; sandbox?: ChecksDeps['sandbox']
  toolbox: () => Toolbox; now?: () => number
}
const README: Partial<Record<RepoName, { file: string; kind: 'public-apis' | 'mcp-servers' }>> = { 'public-apis': { file: 'README.md', kind: 'public-apis' }, 'awesome-mcp-servers': { file: 'README.md', kind: 'mcp-servers' } }

/** Reads every provider of an open-connector download as text (definition.ts + actions.ts); nothing from it is loaded or run. */
export function readConnectors(dir: string): ConnectorEntry[] {
  const root = join(dir, 'src', 'providers'); if (!existsSync(root)) return []
  const out: ConnectorEntry[] = []
  for (const n of readdirSync(root)) {
    const def = join(root, n, 'definition.ts'); if (!existsSync(def)) continue
    try { const e = parseConnectorDefinition(readFileSync(def, 'utf8'), existsSync(join(root, n, 'actions.ts')) ? readFileSync(join(root, n, 'actions.ts'), 'utf8') : ''); if (e) out.push(e) } catch { /* one unreadable provider is skipped */ }
  }
  return out
}

/** Pull → check → review → (owner approves) → use, for the three repos. Downloads stay in quarantine and are never installed or run; a failed check keeps the version in use. */
export function createUpdater(d: UpdaterDeps) {
  const now = d.now ?? Date.now; const stateFile = join(d.dataDir, 'updates.json'); const recordFile = join(d.dataDir, 'versions.json')
  const read = (): Partial<Record<RepoName, UpdateState>> => { try { return JSON.parse(readFileSync(stateFile, 'utf8')) as Partial<Record<RepoName, UpdateState>> } catch { return {} } }
  const save = (s: UpdateState): UpdateState => { const all = read(); all[s.name] = s; atomicWriteFileSync(stateFile, JSON.stringify(all, null, 2)); return s }
  const pd = { liveDir: d.liveDir, recordFile, now }
  const countOf = (name: RepoName, dir: string): number => { const r = README[name]; if (r) return d.toolbox().parse(r.kind, readFileSync(join(dir, r.file), 'utf8')); return readConnectors(dir).length }
  const prevCount = (name: RepoName): number => { const v = d.toolbox().view(); return name === 'public-apis' ? v.apis : name === 'awesome-mcp-servers' ? v.mcps : v.connectors }
  return {
    states: (): UpdateState[] => REPOS.map((r) => read()[r.name] ?? ({ name: r.name, sha: '', dir: '', checkedAt: 0, status: 'checked', report: { ok: false, items: [], licenseChanged: false, lockfileDiff: { added: [], removed: [], changed: [] } }, review: { risk: 'medium', summary: 'Not checked yet.', newDependencies: [], needsLicenseConfirm: false } })),
    /** Downloads the newest version into quarantine and runs every check on it. */
    async check(name: RepoName): Promise<UpdateState> {
      const spec = REPOS.find((r) => r.name === name); if (!spec) throw new Error('Unknown repository.')
      const v = await pullRepo(spec, { git: d.git, quarantineDir: d.quarantineDir }); const inUse = current(name, pd)
      const report = await runChecks(v.dir, inUse, { name, scan: d.scan, sandbox: d.sandbox, prevCount: prevCount(name), index: (dir) => { const count = countOf(name, dir); return { count, tests: count >= (name === 'open-connector' ? 100 : 50) } } })
      return save({ name, sha: v.sha, dir: v.dir, checkedAt: now(), report, review: buildReview(report, name), status: inUse?.sha === v.sha ? 'in-use' : 'checked', inUseSha: inUse?.sha })
    },
    /** The owner's approval: the checked version becomes the one in use and its list replaces the live list. */
    approve(name: RepoName, o: { confirmLicense?: boolean } = {}): { ok: true; state: UpdateState } | { ok: false; error: string } {
      const s = read()[name]; if (!s?.sha || !existsSync(s.dir) && s.status !== 'in-use') return { ok: false, error: 'Check it first.' }
      const p = promote({ name, dir: s.dir, sha: s.sha, report: s.report, approvalId: `ui:${now()}`, confirmLicense: o.confirmLicense }, pd); if (!p.ok) return p
      const dir = current(name, pd)!.dir; const r = README[name]
      try { if (r) d.toolbox().load(r.kind, readFileSync(join(dir, r.file), 'utf8'), now()); else d.toolbox().loadConnectors(readConnectors(dir), now()) } catch (e) { rollback(name, pd); return { ok: false, error: `The new version could not be used: ${e instanceof Error ? e.message : String(e)}` } }
      return { ok: true, state: save({ ...s, dir, status: 'in-use', inUseSha: s.sha }) }
    },
    rollback(name: RepoName): { ok: true; sha: string } | { ok: false; error: string } {
      const r = rollback(name, pd); if (!r.ok) return r
      const dir = current(name, pd)!.dir; const f = README[name]; if (f) d.toolbox().load(f.kind, readFileSync(join(dir, f.file), 'utf8'), now()); else d.toolbox().loadConnectors(readConnectors(dir), now())
      const st = read()[name]; if (st) save({ ...st, status: 'checked', inUseSha: r.sha }); return r
    }
  }
}
