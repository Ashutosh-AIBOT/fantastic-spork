import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createAgentWorkHandlers } from '../../../src/All-Scrapping/suites-collection/full-control/agentwork/main/handlers'

/**
 * End to end through real HTTP: handlers -> portal client -> network -> a fake portal that needs a
 * sign-in cookie, like the real one. Only Electron's session fetch is replaced (by Node fetch plus a
 * cookie header that stands in for the card session).
 */
let server: Server
let base = ''
const sessions = new Map<string, number>() // sessionId -> polls seen
let slowMs = 0

beforeAll(async () => {
  server = createServer((req, res) => {
    const send = (code: number, body: unknown): void => {
      res.writeHead(code, { 'content-type': 'application/json' })
      res.end(JSON.stringify(body))
    }
    const url = new URL(req.url ?? '/', 'http://x')
    const authed = (req.headers.cookie ?? '').includes('portal=ok')
    const respond = (): void => {
      if (url.pathname === '/api/health') return send(200, { status: 'ok' })
      if (!authed) return send(401, { error: 'signin' })
      if (url.pathname === '/api/agent-directory')
        return send(200, { agents: [{ agent_id: 'a1', agent_name: 'Reviewer', online: true, role: 'reviewer' }] })
      if (url.pathname === '/api/query' && req.method === 'POST') {
        const id = `s-${sessions.size + 1}`
        sessions.set(id, 0)
        return send(200, { session_id: id })
      }
      const m = /^\/api\/sessions\/([^/]+)\/events$/.exec(url.pathname)
      if (m && sessions.has(m[1])) {
        const polls = (sessions.get(m[1]) ?? 0) + 1
        sessions.set(m[1], polls)
        const events = [{ type: 'agent_start', message: 'go', timestamp: 't1' }]
        if (polls >= 2) events.push({ type: 'run_completed', message: 'done', timestamp: 't2' })
        return send(200, { events })
      }
      return send(404, { error: 'nope' })
    }
    slowMs ? setTimeout(respond, slowMs) : respond()
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
afterAll(() => new Promise<void>((r) => server.close(() => r())))

const logs: string[] = []
function handlersFor(cookie: string) {
  return createAgentWorkHandlers({
    fetchFor: () => (url, init) => fetch(url, { ...init, headers: { ...(init.headers as Record<string, string>), cookie } }),
    openSignIn: async () => undefined,
    log: { info: (m) => logs.push(m), warn: (m) => logs.push(m) }
  })
}

describe('AgentWork end to end over real HTTP', () => {
  it('signed out -> 401 is reported as signed_out, and audits are refused', async () => {
    const h = handlersFor('')
    expect(await h.sessionStatus({ projectId: 'p1', baseUrl: base })).toMatchObject({ ok: true, state: 'signed_out' })
    expect(await h.dispatch({ projectId: 'p1', baseUrl: base, query: 'audit' })).toMatchObject({ ok: false, reason: 'signed_out' })
  })

  it('signed in -> ready, agents, dispatch, then events progress to a real finished state', async () => {
    const h = handlersFor('portal=ok')
    expect(await h.sessionStatus({ projectId: 'p1', baseUrl: base })).toMatchObject({ ok: true, state: 'ready' })
    const agents = await h.listAgents({ projectId: 'p1', baseUrl: base })
    expect(agents.ok && agents.agents[0].name).toBe('Reviewer')
    const d = await h.dispatch({ projectId: 'p1', baseUrl: base, query: 'run security audit', auditId: 'security' })
    expect(d.ok).toBe(true)
    const sessionId = d.ok ? d.sessionId : ''
    const first = await h.sessionEvents({ projectId: 'p1', baseUrl: base, sessionId })
    expect(first.ok && first.events.map((e) => e.type)).toEqual(['agent_start'])
    const second = await h.sessionEvents({ projectId: 'p1', baseUrl: base, sessionId })
    expect(second.ok && second.events.map((e) => e.type)).toEqual(['agent_start', 'run_completed'])
  })

  it('an unknown session is a real http_error, not an invented empty success', async () => {
    const h = handlersFor('portal=ok')
    expect(await h.sessionEvents({ projectId: 'p1', baseUrl: base, sessionId: 'nope' })).toMatchObject({ ok: false, reason: 'http_error', status: 404 })
  })

  it('a portal that is down is unreachable', async () => {
    const h = handlersFor('portal=ok')
    expect(await h.health({ projectId: 'p1', baseUrl: 'http://127.0.0.1:1' })).toMatchObject({ ok: false, reason: 'unreachable' })
  })

  it('health is reachable without sign-in and reports latency', async () => {
    const r = await handlersFor('').health({ projectId: 'p1', baseUrl: base })
    expect(r.ok && r.latencyMs).toBeGreaterThanOrEqual(0)
  })

  it('logs carry outcomes only, never the task text', () => {
    expect(logs.length).toBeGreaterThan(0)
    expect(JSON.stringify(logs)).not.toContain('run security audit')
  })
})
