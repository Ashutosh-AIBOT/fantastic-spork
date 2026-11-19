import { describe, expect, it, vi } from 'vitest'
import { createPortalClient } from '../../../src/All-Scrapping/suites-collection/full-control/agentwork/main/portal-client'
import { resolveBaseUrl } from '../../../src/All-Scrapping/suites-collection/full-control/agentwork/main/base-url'

const json = (body: unknown, init: ResponseInit = {}): Response =>
  new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' }, ...init })

function clientWith(impl: (url: string, init: RequestInit) => Promise<Response>, timeoutMs?: number) {
  const fetch = vi.fn(impl)
  return { fetch, client: createPortalClient({ fetch, timeoutMs, now: (() => { let t = 1000; return () => (t += 25) })() }) }
}

describe('resolveBaseUrl', () => {
  it('defaults to the standard portal and keeps only the origin', () => {
    expect(resolveBaseUrl()).toEqual({ ok: true, url: 'https://agents.excellencetechnologies.in' })
    expect(resolveBaseUrl('https://x.example.com/some/path?q=1#h')).toEqual({ ok: true, url: 'https://x.example.com' })
  })
  it('rejects plain http (except localhost), credentials and garbage', () => {
    expect(resolveBaseUrl('http://evil.example.com').ok).toBe(false)
    expect(resolveBaseUrl('http://localhost:18743')).toEqual({ ok: true, url: 'http://localhost:18743' })
    expect(resolveBaseUrl('https://user:pw@x.example.com').ok).toBe(false)
    expect(resolveBaseUrl('not a url').ok).toBe(false)
    expect(resolveBaseUrl('javascript:alert(1)').ok).toBe(false)
  })
})

describe('portal client: success mapping', () => {
  it('health reports latency from the injected clock', async () => {
    const { client, fetch } = clientWith(async () => json({ status: 'ok' }))
    const r = await client.health()
    expect(r).toEqual({ ok: true, url: 'https://agents.excellencetechnologies.in/api/health', latencyMs: 25 })
    expect(fetch.mock.calls[0][1].method).toBe('GET')
  })

  it('maps the agent directory and tolerates alternative field names', async () => {
    const { client } = clientWith(async () =>
      json({ agents: [{ agent_id: 'a1', agent_name: 'Ada', online: true, role: 'coder' }, { id: 'b', name: 'Bo' }] })
    )
    const r = await client.listAgents()
    expect(r.ok && r.agents.map((a) => [a.id, a.name, a.presence])).toEqual([['a1', 'Ada', 'Online'], ['b', 'Bo', 'Offline']])
  })

  it('an empty directory is a real empty list, not an invented roster', async () => {
    const { client } = clientWith(async () => json({ agents: [] }))
    expect(await client.listAgents()).toEqual({ ok: true, agents: [] })
  })

  it('dispatch posts the query and returns the portal session id', async () => {
    const { client, fetch } = clientWith(async () => json({ session_id: 's-9', response: 'started' }))
    const r = await client.dispatchQuery({ projectId: 'p1', query: '  audit  ' })
    expect(r).toEqual({ ok: true, sessionId: 's-9', message: 'started' })
    expect(JSON.parse(String(fetch.mock.calls[0][1].body)).query).toBe('audit')
  })

  it('events are mapped from the portal list', async () => {
    const { client } = clientWith(async () => json({ events: [{ type: 'tool', message: 'ran', timestamp: 't1' }] }))
    expect(await client.getSessionEvents({ projectId: 'p1', sessionId: 's-9' })).toEqual({
      ok: true,
      events: [{ type: 'tool', message: 'ran', timestamp: 't1' }]
    })
  })

  it('createAgent returns the id the portal gave', async () => {
    const { client } = clientWith(async () => json({ project_id: 'proj-7' }))
    expect(await client.createAgent({ projectId: 'p1', name: 'Rev', role: 'reviewer' })).toEqual({ ok: true, agentId: 'proj-7' })
  })
})

describe('portal client: failures are never turned into success', () => {
  it('401 and 403 mean signed out', async () => {
    for (const status of [401, 403]) {
      const { client } = clientWith(async () => new Response('', { status }))
      const r = await client.dispatchQuery({ projectId: 'p', query: 'x' })
      expect(r).toMatchObject({ ok: false, reason: 'signed_out', status })
    }
  })

  it('a redirect to another host (login page) means signed out', async () => {
    const res = json({}, {})
    Object.defineProperty(res, 'redirected', { value: true })
    Object.defineProperty(res, 'url', { value: 'https://accounts.google.com/signin' })
    const { client } = clientWith(async () => res)
    expect(await client.listAgents()).toMatchObject({ ok: false, reason: 'signed_out' })
  })

  it('other HTTP errors keep their status', async () => {
    const { client } = clientWith(async () => new Response('boom', { status: 500 }))
    expect(await client.dispatchQuery({ projectId: 'p', query: 'x' })).toMatchObject({ ok: false, reason: 'http_error', status: 500 })
  })

  it('network errors are unreachable and the audit is NOT reported as passed', async () => {
    const { client } = clientWith(async () => { throw new Error('getaddrinfo ENOTFOUND') })
    const r = await client.dispatchQuery({ projectId: 'p', query: 'run the security audit' })
    expect(r).toMatchObject({ ok: false, reason: 'unreachable' })
    expect(JSON.stringify(r)).not.toMatch(/0 critical|passed|success/i)
  })

  it('a slow portal times out', async () => {
    const { client } = clientWith((_u, init) => new Promise((_res, rej) => init.signal?.addEventListener('abort', () => rej(new Error('aborted')))), 20)
    expect(await client.health()).toMatchObject({ ok: false, reason: 'timeout' })
  })

  it('malformed JSON and missing fields are bad_response', async () => {
    expect(await clientWith(async () => new Response('<html>', { status: 200 })).client.listAgents()).toMatchObject({ ok: false, reason: 'bad_response' })
    expect(await clientWith(async () => json({ nope: 1 })).client.listAgents()).toMatchObject({ ok: false, reason: 'bad_response' })
    expect(await clientWith(async () => json({})).client.dispatchQuery({ projectId: 'p', query: 'x' })).toMatchObject({ ok: false, reason: 'bad_response' })
    expect(await clientWith(async () => json({})).client.getSessionEvents({ projectId: 'p', sessionId: 's' })).toMatchObject({ ok: false, reason: 'bad_response' })
    expect(await clientWith(async () => json({})).client.createAgent({ projectId: 'p', name: 'n', role: 'r' })).toMatchObject({ ok: false, reason: 'bad_response' })
  })
})

describe('portal client: input validation happens before any request', () => {
  it('rejects empty/oversized tasks, bad session ids, bad agent names and bad base URLs', async () => {
    const { client, fetch } = clientWith(async () => json({}))
    expect(await client.dispatchQuery({ projectId: 'p', query: '   ' })).toMatchObject({ reason: 'invalid_input' })
    expect(await client.dispatchQuery({ projectId: 'p', query: 'x'.repeat(20001) })).toMatchObject({ reason: 'invalid_input' })
    expect(await client.getSessionEvents({ projectId: 'p', sessionId: '../admin' })).toMatchObject({ reason: 'invalid_input' })
    expect(await client.createAgent({ projectId: 'p', name: '', role: 'r' })).toMatchObject({ reason: 'invalid_input' })
    expect(await client.health('http://evil.example.com')).toMatchObject({ reason: 'invalid_input' })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('encodes the session id in the URL', async () => {
    const { client, fetch } = clientWith(async () => json({ events: [] }))
    await client.getSessionEvents({ projectId: 'p', sessionId: 'a.b-c_1' })
    expect(fetch.mock.calls[0][0]).toBe('https://agents.excellencetechnologies.in/api/sessions/a.b-c_1/events?limit=100')
  })
})
