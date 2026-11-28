import { DATA_NOTE, type CallResult } from './client'
import { ensureGateway, gatewayPolicy, gatewayTokens, httpGateway, type DockerDeps } from './gateway'
import type { ToolboxSettings } from '../settings'

export interface DispatchDeps { docker: DockerDeps; settings: () => ToolboxSettings; github: (req: Req) => Promise<CallResult>; audit?: (l: { at: number; provider: string; operation: string; status: string }) => void; fetch?: typeof fetch }
type Req = { provider: string; operation: string; input: Record<string, unknown> }

/** One entry for every connector call: GitHub goes to the built-in gateway; any other service goes to the local open-connector container (started when needed). Reads run, anything else is refused. */
export function createDispatcher(d: DispatchDeps): (req: Req) => Promise<CallResult> {
  const line = (r: Req, status: string): void => d.audit?.({ at: Date.now(), provider: r.provider, operation: r.operation, status })
  return async (req) => {
    if (req.provider === 'github') return d.github(req)
    const s = d.settings(); if (!s.enabled || !s.tools.connector) { line(req, 'blocked'); return { ok: false, error: 'The connector is switched off.' } }
    const up = await ensureGateway(d.docker)
    if (!up.ok) { line(req, 'error'); return { ok: false, error: up.error === 'no_docker' ? 'Docker is not available on this computer.' : up.error === 'not_installed' ? 'The connector gateway is not installed yet (build its image from the checked download).' : 'The connector gateway did not start.' } }
    const gw = httpGateway(up.url, gatewayTokens(d.docker.dataDir).runtime, d.fetch)
    const p = await gatewayPolicy(s, (a, b) => gw.opType(a, b)).check(req.provider, req.operation)
    if (!p.allowed) { line(req, 'blocked'); return { ok: false, needsApproval: p.needsApproval, error: p.reason ?? 'Blocked.' } }
    try { const data = await gw.call(req.provider, req.operation, req.input); line(req, 'ok'); return { ok: true, note: DATA_NOTE, data } } catch (e) { line(req, 'error'); return { ok: false, error: e instanceof Error ? e.message.slice(0, 300) : 'The connector failed.' } }
  }
}
