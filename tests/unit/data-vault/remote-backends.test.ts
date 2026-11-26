import { describe, expect, it } from 'vitest'
import { GitHubBackend, HuggingFaceBackend, type Fetch } from '../../../src/main/data-vault/backends'
import { deriveKeys } from '../../../src/main/data-vault/crypto'
import { DataVault } from '../../../src/main/data-vault/vault'

const keys = deriveKeys(Buffer.alloc(32, 3))
const TOKEN = 'test-token-value'
type Res = Awaited<ReturnType<Fetch>>
const res = (status: number, body: unknown): Res => ({ ok: status < 300, status, text: async () => (typeof body === 'string' ? body : JSON.stringify(body)), json: async () => body })

/** A tiny in-memory GitHub Git Data API: blobs, trees (with base_tree), commits, one branch. */
function fakeGitHub(): { fetch: Fetch; files: Map<string, string>; authOk: () => boolean; calls: string[] } {
  const blobs = new Map<string, string>(); const trees = new Map<string, Map<string, string>>(); const commits = new Map<string, { tree: string }>()
  let head: string | null = null; let n = 0; let badAuth = false; const calls: string[] = []
  const files = new Map<string, string>()
  const fetch: Fetch = async (url, init = {}) => {
    calls.push(`${init.method ?? 'GET'} ${url.replace('https://api.github.com/repos/yamiclaws/cosmic-vault', '')}`)
    if (init.headers?.authorization !== `Bearer ${TOKEN}`) badAuth = true
    const body = init.body ? JSON.parse(init.body) : null
    const path = url.replace('https://api.github.com/repos/yamiclaws/cosmic-vault', '')
    if (path === '/git/ref/heads/main') return head ? res(200, { object: { sha: head } }) : res(404, 'Not Found')
    if (path.startsWith('/git/commits/') && (init.method ?? 'GET') === 'GET') return res(200, { tree: { sha: commits.get(path.slice(13))!.tree } })
    if (path.startsWith('/git/trees/') && (init.method ?? 'GET') === 'GET') return res(200, { tree: [...trees.get(path.slice(11).split('?')[0]!)!.keys()].map((p) => ({ path: p })) })
    if (path === '/git/blobs') { const sha = `b${++n}`; blobs.set(sha, body.content); return res(201, { sha }) }
    if (path === '/git/trees') { const t = new Map(body.base_tree ? trees.get(body.base_tree) : []); for (const e of body.tree) t.set(e.path, e.sha); const sha = `t${++n}`; trees.set(sha, t); return res(201, { sha }) }
    if (path === '/git/commits') { const sha = `c${++n}`; commits.set(sha, { tree: body.tree }); return res(201, { sha }) }
    if (path === '/git/refs' || path === '/git/refs/heads/main') { head = body.sha; files.clear(); for (const [p, b] of trees.get(commits.get(head!)!.tree)!) files.set(p, blobs.get(b)!); return res(200, {}) }
    if (path.startsWith('/contents/')) { const f = files.get(path.slice(10).split('?')[0]!); return f ? res(200, f) : res(404, 'nope') }
    return res(500, `unexpected ${path}`)
  }
  return { fetch, files, authOk: () => !badAuth, calls }
}

/** A tiny in-memory Hugging Face dataset: NDJSON commits, tree listing, resolve. */
function fakeHf(): { fetch: Fetch; files: Map<string, string> } {
  const files = new Map<string, string>()
  const fetch: Fetch = async (url, init = {}) => {
    if (init.headers?.authorization !== `Bearer ${TOKEN}`) return res(401, 'bad token')
    const base = 'https://huggingface.co/'
    if (url.startsWith(`${base}api/datasets/yamiclaws/cosmic-vault/tree/main/objects`)) return files.size ? res(200, [...files.keys()].map((path) => ({ path, type: 'file' }))) : res(404, 'none')
    if (url === `${base}api/datasets/yamiclaws/cosmic-vault/commit/main` && init.method === 'POST') {
      expect(init.headers?.['content-type']).toBe('application/x-ndjson')
      const lines = init.body!.split('\n').map((l) => JSON.parse(l) as { key: string; value: { path: string; content: string; encoding: string } })
      expect(lines[0]!.key).toBe('header')
      for (const l of lines.slice(1)) { expect(l.value.encoding).toBe('base64'); files.set(l.value.path, Buffer.from(l.value.content, 'base64').toString('utf8')) }
      return res(200, { commitOid: 'x' })
    }
    if (url.startsWith(`${base}datasets/yamiclaws/cosmic-vault/resolve/main/`)) { const f = files.get(url.split('/resolve/main/')[1]!); return f ? res(200, f) : res(404, 'no') }
    return res(500, `unexpected ${url}`)
  }
  return { fetch, files }
}

describe('remote storage places', () => {
  it('GitHub: one commit per batch on an empty repo, dedupes next time, restores; token only in the auth header', async () => {
    const gh = fakeGitHub()
    const b = new GitHubBackend('yamiclaws/cosmic-vault', async () => TOKEN, gh.fetch)
    const v = new DataVault(keys, [b])
    const r = await v.backup([{ path: 'logs/a.log', bytes: Buffer.from('line one') }], 'first')
    expect(r.uploaded[b.label]).toBe(2)
    expect([...gh.files.keys()].every((p) => /^objects\/[0-9a-f]{2}\/[0-9a-f]{64}\.b64$/.test(p))).toBe(true)
    expect([...gh.files.values()].join('')).not.toContain('line one')
    const again = await v.backup([{ path: 'logs/a.log', bytes: Buffer.from('line one') }], 'second')
    expect(again.uploaded[b.label]).toBe(1)
    expect((await v.snapshotsOn(b)).map((s) => s.label)).toEqual(['first', 'second'])
    expect((await v.verify(r.snapshot.id, b)).ok).toBe(true)
    expect(gh.authOk()).toBe(true)
    expect(gh.calls.join(' ')).not.toContain(TOKEN)
  })

  it('Hugging Face: NDJSON commit of base64 text files (no LFS), list and restore', async () => {
    const hf = fakeHf()
    const b = new HuggingFaceBackend('yamiclaws/cosmic-vault', async () => TOKEN, hf.fetch)
    const v = new DataVault(keys, [b])
    const r = await v.backup([{ path: 'r.json', bytes: Buffer.from('{"ok":true}') }], 'hf')
    expect(hf.files.size).toBe(3)
    expect([...hf.files.values()].every((t) => /^[A-Za-z0-9+/=]+$/.test(t))).toBe(true)
    expect((await v.verify(r.snapshot.id, b)).ok).toBe(true)
    expect((await v.manifest(r.snapshot.id, b)).files[0]!.path).toBe('r.json')
  })

  it('stores to several places at once and reports each', async () => {
    const gh = new GitHubBackend('yamiclaws/cosmic-vault', async () => TOKEN, fakeGitHub().fetch)
    const hf = new HuggingFaceBackend('yamiclaws/cosmic-vault', async () => TOKEN, fakeHf().fetch)
    const r = await new DataVault(keys, [gh, hf]).backup([{ path: 'x', bytes: Buffer.from('x') }], 'both')
    expect(r.uploaded).toEqual({ 'github:yamiclaws/cosmic-vault': 2, 'huggingface:yamiclaws/cosmic-vault': 2 })
  })

  it('refuses malformed repo names and object ids', () => {
    expect(() => new GitHubBackend('../etc', async () => TOKEN, fakeGitHub().fetch)).toThrow('owner/name')
    expect(() => new HuggingFaceBackend('a b', async () => TOKEN, fakeHf().fetch)).toThrow('owner/name')
    expect(() => new GitHubBackend('yamiclaws/..', async () => TOKEN, fakeGitHub().fetch)).toThrow('owner/name')
    expect(() => new GitHubBackend('a/b/c', async () => TOKEN, fakeGitHub().fetch)).toThrow('owner/name')
    expect(new GitHubBackend('yamiclaws/.github', async () => TOKEN, fakeGitHub().fetch).label).toBe('github:yamiclaws/.github')
  })
})
