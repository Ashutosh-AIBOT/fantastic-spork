import { describe, expect, it, vi } from 'vitest'
import { createAgentWorkHandlers } from '../../../src/All-Scrapping/suites-collection/full-control/agentwork/main/handlers'

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

function setup(respond: (projectId: string, url: string) => Promise<Response>, profileIdFor?: (projectId: string) => Promise<string | undefined>) {
  const fetchFor = vi.fn((projectId: string, _profileId?: string) => (url: string) => respond(projectId, url))
  const openSignIn = vi.fn().mockResolvedValue(undefined)
  const log = { info: vi.fn(), warn: vi.fn() }
  const handlers = createAgentWorkHandlers({
    fetchFor: fetchFor as never,
    openSignIn,
    profileIdFor,
    log,
    now: () => new Date('2026-11-16T12:00:00Z')
  })
  return { handlers, fetchFor, openSignIn, log }
}

describe('agentwork handlers: card isolation and validation', () => {
  it('uses the session of the card that made the call, never another card', async () => {
    const seen: string[] = []
    const { handlers, fetchFor } = setup(async (projectId) => {
      seen.push(projectId)
      return json({ agents: [] })
    })
    await handlers.listAgents({ projectId: 'card-A' })
    await handlers.listAgents({ projectId: 'card-B' })
    expect(fetchFor.mock.calls.map((c) => c[0])).toEqual(['card-A', 'card-B'])
    expect(seen).toEqual(['card-A', 'card-B'])
  })

  it.each(['', '../x', 'a b', 'p/../q', 'x'.repeat(200)])('rejects the card id %j without touching any session', async (bad) => {
    const { handlers, fetchFor } = setup(async () => json({}))
    const r = await handlers.listAgents({ projectId: bad })
    expect(r).toMatchObject({ ok: false, reason: 'invalid_input' })
    expect(fetchFor).not.toHaveBeenCalled()
  })
})

describe('agentwork handlers: session status', () => {
  it('ready when the authenticated directory call works', async () => {
    const { handlers } = setup(async () => json({ agents: [] }))
    expect(await handlers.sessionStatus({ projectId: 'p1' })).toEqual({ ok: true, state: 'ready', checkedAt: '2026-11-16T12:00:00.000Z' })
  })

  it('signed_out on 401', async () => {
    const { handlers } = setup(async () => new Response('', { status: 401 }))
    expect(await handlers.sessionStatus({ projectId: 'p1' })).toMatchObject({ ok: true, state: 'signed_out' })
  })

  it('unreachable on a network error', async () => {
    const { handlers } = setup(async () => {
      throw new Error('ENOTFOUND')
    })
    expect(await handlers.sessionStatus({ projectId: 'p1' })).toMatchObject({ ok: true, state: 'unreachable' })
  })

  it('passes a real failure through when the portal answers something unexpected', async () => {
    const { handlers } = setup(async () => new Response('x', { status: 500 }))
    expect(await handlers.sessionStatus({ projectId: 'p1' })).toMatchObject({ ok: false, reason: 'http_error', status: 500 })
  })
})

describe('agentwork handlers: logging and sign-in', () => {
  it('logs outcomes but never the task text', async () => {
    const { handlers, log } = setup(async () => new Response('', { status: 500 }))
    await handlers.dispatch({ projectId: 'p1', query: 'SECRET-TASK-TEXT api_key=abc', auditId: 'security' })
    const all = JSON.stringify([log.info.mock.calls, log.warn.mock.calls])
    expect(all).toContain('dispatch failed')
    expect(all).toContain('security')
    expect(all).not.toContain('SECRET-TASK-TEXT')
    expect(all).not.toContain('api_key')
  })

  it('a failed dispatch is a failure, not a passed audit', async () => {
    const { handlers } = setup(async () => {
      throw new Error('down')
    })
    const r = await handlers.dispatch({ projectId: 'p1', query: 'run security audit' })
    expect(r).toMatchObject({ ok: false, reason: 'unreachable' })
  })

  it('sign-in opens the normalised portal origin for that card', async () => {
    const { handlers, openSignIn } = setup(async () => json({}))
    const r = await handlers.signIn({ projectId: 'p1', baseUrl: 'https://portal.example.com/deep/link?x=1' })
    expect(r).toEqual({ ok: true, opened: true })
    expect(openSignIn).toHaveBeenCalledWith('p1', 'https://portal.example.com', undefined)
  })

  it('sign-in refuses a non-https address and a bad card id', async () => {
    const { handlers, openSignIn } = setup(async () => json({}))
    expect(await handlers.signIn({ projectId: 'p1', baseUrl: 'http://evil.example.com' })).toMatchObject({ ok: false, reason: 'invalid_input' })
    expect(await handlers.signIn({ projectId: '../x' })).toMatchObject({ ok: false, reason: 'invalid_input' })
    expect(openSignIn).not.toHaveBeenCalled()
  })

  it('uses the profile of the card, looked up in main, so the panel shares the AgentWork tab login', async () => {
    const { handlers, fetchFor, openSignIn } = setup(async () => json({ agents: [] }), async (id) => (id === 'card-A' ? 'prof-1' : undefined))
    await handlers.listAgents({ projectId: 'card-A' })
    await handlers.listAgents({ projectId: 'card-B' })
    expect(fetchFor.mock.calls).toEqual([['card-A', 'prof-1'], ['card-B', undefined]])
    await handlers.signIn({ projectId: 'card-A' })
    expect(openSignIn).toHaveBeenCalledWith('card-A', 'https://agents.excellencetechnologies.in', 'prof-1')
  })

  it('a failing profile lookup falls back to the card session instead of failing the call', async () => {
    const { handlers, fetchFor } = setup(async () => json({ agents: [] }), async () => { throw new Error('store down') })
    expect(await handlers.listAgents({ projectId: 'card-A' })).toMatchObject({ ok: true })
    expect(fetchFor.mock.calls[0]).toEqual(['card-A', undefined])
  })
})
