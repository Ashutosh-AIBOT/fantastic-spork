import { createHash } from 'node:crypto'

export type FetchFn = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown>; text: () => Promise<string> }>
export interface FileToPush { path: string; content: Buffer }
const REPO = /^[\w.-]{1,100}\/[\w.-]{1,100}$/
const SAFE_PATH = /^[a-zA-Z0-9][a-zA-Z0-9._\-/]{0,200}$/
const blobSha = (b: Buffer): string => createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')

/**
 * Commits plain files at paths into one GitHub repo, one commit per call (Git Data API), and can read a file back to check it.
 * The token is asked for on every call and never stored, logged or put in a URL. Paths are checked: no `..`, no leading slash.
 */
export class GitHubFiles {
  constructor(private readonly repo: string, private readonly token: () => Promise<string>, private readonly fetchFn: FetchFn, private readonly branch = 'main') { if (!REPO.test(repo)) throw new Error('bad repo name') }
  private async call(path: string, method = 'GET', body?: unknown): Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }> {
    return this.fetchFn(`https://api.github.com/repos/${this.repo}${path}`, { method, headers: { authorization: `Bearer ${await this.token()}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) })
  }
  private async must<T>(r: { ok: boolean; status: number; json: () => Promise<unknown> }, what: string): Promise<T> { if (!r.ok) throw new Error(`GitHub ${what} failed (${r.status})`); return (await r.json()) as T }
  /** Is the repo private? (GitHub says; anything else counts as not private.) */
  async isPrivate(): Promise<boolean | null> { const r = await this.call(''); if (r.status === 404) return null; if (!r.ok) return false; return ((await r.json()) as { private?: unknown }).private === true }

  async putFiles(files: readonly FileToPush[], message: string): Promise<{ commit: string; shas: Record<string, string> }> {
    for (const f of files) if (!SAFE_PATH.test(f.path) || f.path.includes('..') || f.path.includes('//')) throw new Error(`refused path: ${f.path.slice(0, 60)}`)
    const shas = Object.fromEntries(files.map((f) => [f.path, blobSha(f.content)]))
    const ref = await this.call(`/git/ref/heads/${this.branch}`)
    if (ref.status === 404 || ref.status === 409) { // an empty repo has no branch: the first file goes through the contents API, the rest follow
      const first = files[0]!; await this.must(await this.call(`/contents/${first.path}`, 'PUT', { message, content: first.content.toString('base64'), branch: this.branch }), 'first file')
      if (files.length === 1) return { commit: 'first', shas }
      return { ...(await this.putFiles(files.slice(1), message)), shas }
    }
    const head = (await this.must<{ object: { sha: string } }>(ref, 'read branch')).object.sha
    const base = (await this.must<{ tree: { sha: string } }>(await this.call(`/git/commits/${head}`), 'read commit')).tree.sha
    const tree: Array<{ path: string; mode: string; type: string; sha: string }> = []
    for (const f of files) { const b = await this.must<{ sha: string }>(await this.call('/git/blobs', 'POST', { content: f.content.toString('base64'), encoding: 'base64' }), 'upload file'); tree.push({ path: f.path, mode: '100644', type: 'blob', sha: b.sha }) }
    const t = await this.must<{ sha: string }>(await this.call('/git/trees', 'POST', { base_tree: base, tree }), 'create tree')
    const c = await this.must<{ sha: string }>(await this.call('/git/commits', 'POST', { message, tree: t.sha, parents: [head] }), 'create commit')
    await this.must(await this.call(`/git/refs/heads/${this.branch}`, 'PATCH', { sha: c.sha }), 'move branch')
    return { commit: c.sha, shas }
  }
  /** Reads a file back and says whether it is exactly what was sent. */
  async verify(path: string, content: Buffer): Promise<boolean> {
    if (!SAFE_PATH.test(path) || path.includes('..') || path.includes('//')) return false // the same rule as for writing
    const r = await this.call(`/contents/${path}?ref=${this.branch}`); if (!r.ok) return false
    return ((await r.json()) as { sha?: string }).sha === blobSha(content)
  }
}
export { blobSha }
