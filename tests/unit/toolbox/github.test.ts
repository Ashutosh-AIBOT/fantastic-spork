import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildPolicy, callAction, createTokenStore, githubGateway } from '../../../src/main/toolbox/connector'
import { DEFAULTS } from '../../../src/main/toolbox/settings'

const resp = (body: unknown, status = 200) => async () => ({ ok: status < 300, status, json: async () => body })
const policy = buildPolicy({ ...DEFAULTS, tools: { ...DEFAULTS.tools, connector: true } })

describe('built-in GitHub gateway', () => {
  it('lists issues (not pull requests) as short records and sends the token only as a header to api.github.com', async () => {
    const seen: Array<{ url: string; auth: string }> = []
    const gw = githubGateway(() => 'ghp_secret_token', async (url, init) => { seen.push({ url, auth: init.headers.authorization! }); return { ok: true, status: 200, json: async () => [{ number: 1, title: 'Bug', state: 'open', html_url: 'u', updated_at: 't' }, { number: 2, title: 'PR', pull_request: {} }] } })
    const r = await callAction(gw, policy, { provider: 'github', operation: 'list_issues', input: { owner: 'a', repo: 'b' } }, () => undefined)
    expect(r.ok).toBe(true); expect(r.data).toEqual([{ number: 1, title: 'Bug', state: 'open', url: 'u', updated: 't' }])
    expect(seen[0]!.url.startsWith('https://api.github.com/repos/a/b/issues')).toBe(true); expect(seen[0]!.auth).toBe('Bearer ghp_secret_token'); expect(JSON.stringify(r)).not.toContain('ghp_secret_token')
  })
  it('refuses bad names, path traversal and missing token; writes need approval; unknown actions are blocked', async () => {
    const gw = githubGateway(() => 'tok', resp([]))
    for (const input of [{ owner: 'a/b', repo: 'x' }, { owner: 'a', repo: '../x' }]) expect((await callAction(gw, policy, { provider: 'github', operation: 'list_issues', input }, () => undefined)).ok).toBe(false)
    expect((await callAction(gw, policy, { provider: 'github', operation: 'get_file', input: { owner: 'a', repo: 'b', path: '../../etc/passwd' } }, () => undefined)).error).toContain('path')
    expect((await callAction(githubGateway(() => null, resp([])), policy, { provider: 'github', operation: 'list_issues', input: { owner: 'a', repo: 'b' } }, () => undefined)).error).toContain('No GitHub token')
    expect(await callAction(gw, buildPolicy({ ...DEFAULTS, tools: { ...DEFAULTS.tools, connector: true } }, [{ provider: 'github', operation: 'create_issue', read: false }]), { provider: 'github', operation: 'create_issue', input: {} }, () => undefined)).toMatchObject({ ok: false, needsApproval: true })
    expect((await callAction(gw, policy, { provider: 'github', operation: 'delete_repo', input: {} }, () => undefined)).ok).toBe(false)
  })
  it('turns 401 and 404 into plain messages; a file is decoded and cut', async () => {
    expect((await callAction(githubGateway(() => 't', resp({}, 401)), policy, { provider: 'github', operation: 'list_pull_requests', input: { owner: 'a', repo: 'b' } }, () => undefined)).error).toContain('refused the token')
    expect((await callAction(githubGateway(() => 't', resp({}, 404)), policy, { provider: 'github', operation: 'get_issue', input: { owner: 'a', repo: 'b', number: 3 } }, () => undefined)).error).toContain('404')
    const file = await callAction(githubGateway(() => 't', resp({ encoding: 'base64', content: Buffer.from('hello'.repeat(5000)).toString('base64'), size: 25000 })), policy, { provider: 'github', operation: 'get_file', input: { owner: 'a', repo: 'b', path: 'src/x.ts' } }, () => undefined)
    expect((file.data as { text: string }).text.length).toBe(8000)
  })
})
describe('token store', () => {
  const cipher = { encrypt: (p: string) => `enc:${Buffer.from(p).toString('base64')}`, decrypt: (c: string) => Buffer.from(c.slice(4), 'base64').toString() }
  it('keeps the token encrypted on disk, reads it back, rejects odd values and clears', () => {
    const f = join(mkdtempSync(join(tmpdir(), 'tok-')), 'github.token'); const s = createTokenStore(f, cipher)
    expect(s.has()).toBe(false); s.set('  ghp_abcdefgh  '); expect(s.has()).toBe(true); expect(readFileSync(f, 'utf8')).not.toContain('ghp_abcdefgh'); expect(s.get()).toBe('ghp_abcdefgh')
    expect(() => s.set('short')).toThrow(); expect(() => s.set('has space inside')).toThrow(); s.clear(); expect(s.has()).toBe(false); expect(s.get()).toBeNull()
  })
})
