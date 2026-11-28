import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../../storage/atomic-write'
import type { Gateway } from './client'
import type { Policy } from './policy'
import type { ToolboxSettings } from '../settings'

export const CONTAINER = 'cosmic-open-connector'
export const GATEWAY_PORT = 3000
export interface GatewayTokens { admin: string; runtime: string }
export interface DockerDeps { docker: (args: string[]) => Promise<string>; dataDir: string; image: string; fetch?: typeof fetch; sleep?: (ms: number) => Promise<void> }

/** The two bearer tokens of the local gateway, made once and kept in a 0600 file next to its data (never sent to the window). */
export function gatewayTokens(dataDir: string): GatewayTokens {
  const f = join(dataDir, 'gateway.tokens.json')
  try { const t = JSON.parse(readFileSync(f, 'utf8')) as GatewayTokens; if (t.admin && t.runtime) return t } catch { /* made below */ }
  mkdirSync(dataDir, { recursive: true, mode: 0o700 }); const t = { admin: randomBytes(24).toString('hex'), runtime: randomBytes(24).toString('hex') }
  atomicWriteFileSync(f, JSON.stringify(t), { mode: 0o600 }); return t
}

/** The docker arguments for the gateway: only on 127.0.0.1, 1 GB and 1 CPU, no extra privileges, a read-only root with one data folder, run as the owner of that folder (not root). */
export function runArgs(d: DockerDeps, t: GatewayTokens): string[] {
  return ['run', '-d', '--name', CONTAINER, '--restart', 'no', '--memory', '1g', '--cpus', '1', '--pids-limit', '256', '--user', `${process.getuid?.() ?? 1000}:${process.getgid?.() ?? 1000}`, '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges', '--read-only', '--tmpfs', '/tmp',
    '-p', `127.0.0.1:${GATEWAY_PORT}:3000`, '-v', `${join(d.dataDir, 'data')}:/app/data`, '-e', `OOMOL_CONNECT_ADMIN_TOKEN=${t.admin}`, '-e', `OOMOL_CONNECT_RUNTIME_TOKEN=${t.runtime}`, d.image]
}
const state = async (d: DockerDeps): Promise<'running' | 'stopped' | 'missing'> => {
  try { return (await d.docker(['inspect', '-f', '{{.State.Running}}', CONTAINER])).trim() === 'true' ? 'running' : 'stopped' } catch { return 'missing' }
}
export async function imageReady(d: DockerDeps): Promise<boolean> { try { await d.docker(['image', 'inspect', d.image]); return true } catch { return false } }

let starting: Promise<Awaited<ReturnType<typeof startGateway>>> | null = null
/** Starts the local connector gateway when a call needs it and waits until it answers; calls that arrive meanwhile share the one start. */
export function ensureGateway(d: DockerDeps): ReturnType<typeof startGateway> { return (starting ??= startGateway(d).finally(() => { starting = null })) }
async function startGateway(d: DockerDeps): Promise<{ ok: true; url: string } | { ok: false; error: 'no_docker' | 'not_installed' | 'start_failed' }> {
  if (!(await imageReady(d).catch(() => false))) return { ok: false, error: (await d.docker(['version']).then(() => true, () => false)) ? 'not_installed' : 'no_docker' }
  const s = await state(d); const url = `http://127.0.0.1:${GATEWAY_PORT}`
  try {
    if (s === 'stopped') await d.docker(['start', CONTAINER])
    if (s === 'missing') { mkdirSync(join(d.dataDir, 'data'), { recursive: true, mode: 0o700 }); await d.docker(runArgs(d, gatewayTokens(d.dataDir))) }
    const f = d.fetch ?? fetch; const sleep = d.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)))
    for (let i = 0; i < 40; i++) { try { if ((await f(`${url}/v1/actions?service=hackernews`, { headers: { authorization: `Bearer ${gatewayTokens(d.dataDir).runtime}` }, signal: AbortSignal.timeout(2000) })).ok) return { ok: true, url } } catch { /* not up yet */ } await sleep(1000) }
  } catch { /* falls through */ }
  return { ok: false, error: 'start_failed' }
}
export const stopGateway = async (d: DockerDeps): Promise<void> => { if ((await state(d)) === 'running') await d.docker(['stop', '-t', '5', CONTAINER]) }
export const gatewayRunning = async (d: DockerDeps): Promise<boolean> => (await state(d)) === 'running'

type Op = { service: string; name: string; operationType?: string }
/** A Gateway over the local open-connector HTTP API (`/v1/actions/<service>.<action>`), with the runtime token. Answers are cut to 12,000 characters. */
export function httpGateway(base: string, runtimeToken: string, f: typeof fetch = fetch): Gateway & { opType: (provider: string, op: string) => Promise<string | null> } {
  const headers = { authorization: `Bearer ${runtimeToken}`, 'content-type': 'application/json' }; const cache = new Map<string, Map<string, string>>()
  const opType = async (provider: string, op: string): Promise<string | null> => {
    if (!/^[a-z0-9_]{1,60}$/.test(provider)) return null
    if (!cache.has(provider)) { const r = await f(`${base}/v1/actions?service=${provider}`, { headers, signal: AbortSignal.timeout(10_000) }); const j = (r.ok ? await r.json() : {}) as { data?: Op[]; actions?: Op[] } | Op[]; const list = Array.isArray(j) ? j : j.data ?? j.actions ?? []; cache.set(provider, new Map(list.map((a) => [a.name, a.operationType ?? ''] as [string, string]))) }
    return cache.get(provider)!.get(op) || null
  }
  return {
    opType,
    async call(provider, op, input) {
      if (!/^[a-z0-9_]{1,60}$/.test(provider) || !/^[a-z0-9_]{1,80}$/.test(op)) throw new Error('That action name is not valid.')
      const r = await f(`${base}/v1/actions/${provider}.${op}`, { method: 'POST', headers, body: JSON.stringify({ input }), signal: AbortSignal.timeout(30_000) })
      const text = (await r.text()).slice(0, 12_000); if (!r.ok) throw new Error(`The connector answered ${r.status}: ${text.slice(0, 200)}`)
      try { return JSON.parse(text) } catch { return text }
    }
  }
}

/** Reads on any service of the catalog run when the connector switch is on; a write, or an action the gateway does not list, is refused here (writes need the approval flow). */
export function gatewayPolicy(s: ToolboxSettings, typeOf: (p: string, o: string) => Promise<string | null>): { check: (p: string, o: string) => Promise<ReturnType<Policy['check']>> } {
  return { async check(p, o) {
    if (!s.enabled || !s.tools.connector) return { allowed: false, needsApproval: false, reason: 'The connector is switched off.' }
    const t = await typeOf(p, o).catch(() => null)
    if (!t) return { allowed: false, needsApproval: false, reason: 'The gateway does not list that action.' }
    return t === 'read' ? { allowed: true, needsApproval: false } : { allowed: false, needsApproval: true, reason: 'This changes something outside the app, so it is not run (needs your approval).' }
  } }
}
export const gatewayInstalled = (dataDir: string): boolean => existsSync(join(dataDir, 'gateway.tokens.json'))
