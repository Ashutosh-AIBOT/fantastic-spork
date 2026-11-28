import { mkdtempSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createDispatcher, ensureGateway, gatewayTokens, runArgs } from '../../../src/main/toolbox/connector'
import { DEFAULTS } from '../../../src/main/toolbox/settings'

const dir = (): string => mkdtempSync(join(tmpdir(), 'gw-'))
const on = { ...DEFAULTS, tools: { ...DEFAULTS.tools, connector: true } }
function fakeDocker(state: 'running' | 'stopped' | 'missing' | 'noimage' | 'nodocker') {
  const calls: string[][] = []
  const docker = async (a: string[]): Promise<string> => {
    calls.push(a)
    if (state === 'nodocker') throw new Error('no docker')
    if (a[0] === 'image') { if (state === 'noimage') throw new Error('no image'); return '' }
    if (a[0] === 'inspect') { if (state === 'missing') throw new Error('no such'); return state === 'running' ? 'true' : 'false' }
    return ''
  }
  return { docker, calls }
}
const okFetch = (actions: unknown): typeof fetch => (async (url: string, init?: { method?: string }) => {
  if (String(url).includes('/v1/actions?service=')) return { ok: true, status: 200, json: async () => ({ success: true, data: actions }), text: async () => '' }
  return { ok: true, status: 200, text: async () => JSON.stringify({ ok: 1, method: init?.method }) }
}) as never

describe('local connector gateway', () => {
  it('tokens are made once, kept in a 0600 file and are stable', () => {
    const d = dir(); const a = gatewayTokens(d); expect(gatewayTokens(d)).toEqual(a); expect(a.admin).toHaveLength(48); expect(statSync(join(d, 'gateway.tokens.json')).mode & 0o777).toBe(0o600)
  })
  it('the container is limited: localhost only, 1 GB, no capabilities, read-only root, no new privileges', () => {
    const args = runArgs({ docker: async () => '', dataDir: '/d', image: 'img:1' }, { admin: 'a', runtime: 'r' }).join(' ')
    for (const s of ['127.0.0.1:3000:3000', '--memory 1g', '--cap-drop ALL', '--read-only', '--user', 'no-new-privileges', '--restart no']) expect(args).toContain(s); expect(args).not.toContain('0.0.0.0')
  })
  it('starts a stopped or missing container, leaves a running one, and reports no image / no docker plainly', async () => {
    for (const [st, expectCall] of [['stopped', 'start'], ['missing', 'run'], ['running', null]] as const) {
      const f = fakeDocker(st); const r = await ensureGateway({ docker: f.docker, dataDir: dir(), image: 'i', fetch: okFetch([]), sleep: async () => undefined }); expect(r.ok).toBe(true)
      expect(f.calls.some((c) => c[0] === expectCall)).toBe(expectCall !== null)
    }
    expect(await ensureGateway({ docker: fakeDocker('noimage').docker, dataDir: dir(), image: 'i' })).toEqual({ ok: false, error: 'not_installed' })
    expect(await ensureGateway({ docker: fakeDocker('nodocker').docker, dataDir: dir(), image: 'i' })).toEqual({ ok: false, error: 'no_docker' })
  })
  it('two calls arriving together start the container once', async () => {
    const f = fakeDocker('missing'); const d = { docker: f.docker, dataDir: dir(), image: 'i', fetch: okFetch([]), sleep: async () => undefined }
    const [a, b] = await Promise.all([ensureGateway(d), ensureGateway(d)]); expect(a.ok && b.ok).toBe(true); expect(f.calls.filter((c) => c[0] === 'run')).toHaveLength(1)
  })
  it('dispatcher: GitHub goes to the built-in gateway; a read of another service runs; a write or unknown action is refused; off means off', async () => {
    const fx = okFetch([{ service: 'hackernews', name: 'get_top_stories', operationType: 'read' }, { service: 'hackernews', name: 'post_comment', operationType: 'write' }])
    const mk = (settings = on) => createDispatcher({ docker: { docker: fakeDocker('running').docker, dataDir: dir(), image: 'i', sleep: async () => undefined, fetch: fx }, settings: () => settings, github: async () => ({ ok: true, data: 'gh' }), fetch: okFetch([{ service: 'hackernews', name: 'get_top_stories', operationType: 'read' }, { service: 'hackernews', name: 'post_comment', operationType: 'write' }]) })
    expect(await mk()({ provider: 'github', operation: 'x', input: {} })).toMatchObject({ data: 'gh' })
    expect(await mk()({ provider: 'hackernews', operation: 'get_top_stories', input: {} })).toMatchObject({ ok: true, data: { ok: 1, method: 'POST' } })
    expect(await mk()({ provider: 'hackernews', operation: 'post_comment', input: {} })).toMatchObject({ ok: false, needsApproval: true })
    expect(await mk()({ provider: 'hackernews', operation: 'nope', input: {} })).toMatchObject({ ok: false, error: expect.stringContaining('does not list') })
    expect(await mk({ ...on, tools: { ...on.tools, connector: false } })({ provider: 'hackernews', operation: 'get_top_stories', input: {} })).toMatchObject({ ok: false, error: expect.stringContaining('off') })
    expect(await mk()({ provider: '../x', operation: 'a', input: {} })).toMatchObject({ ok: false })
  })
})
