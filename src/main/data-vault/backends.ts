import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'

/**
 * A storage place for sealed objects. It only ever sees object ids (keyed hashes) and base64 text of ciphertext.
 * Objects are text so GitHub and Hugging Face accept them without Git LFS.
 */
export interface Backend {
  readonly label: string
  /** Ids already stored (for deduplication and verify). */
  list(): Promise<Set<string>>
  /** Stores many objects in one go (one commit on GitHub/HF). */
  putMany(objects: ReadonlyArray<{ id: string; sealed: Buffer }>, message: string): Promise<void>
  get(id: string): Promise<Buffer>
}

const pathOf = (id: string): string => `objects/${id.slice(0, 2)}/${id}.b64`
const ID = /^[0-9a-f]{64}$/
const checkId = (id: string): string => { if (!ID.test(id)) throw new Error('bad object id'); return id }
/** `owner/name` only: no `.`/`..` parts, so a name can never point a request at another API path. */
const checkRepo = (repo: string): void => {
  const parts = repo.split('/')
  if (parts.length !== 2 || parts.some((x) => !/^[\w.-]{1,100}$/.test(x) || x === '.' || x === '..')) throw new Error('repo must be owner/name')
}

/** A folder or external disk. */
export class LocalBackend implements Backend {
  constructor(private readonly root: string, readonly label = `local:${root}`) {}
  async list(): Promise<Set<string>> {
    const ids = new Set<string>()
    const objects = join(this.root, 'objects')
    if (!existsSync(objects)) return ids
    for (const d of readdirSync(objects)) for (const f of readdirSync(join(objects, d))) if (f.endsWith('.b64')) ids.add(f.slice(0, -4))
    return ids
  }
  async putMany(objects: ReadonlyArray<{ id: string; sealed: Buffer }>): Promise<void> {
    for (const o of objects) {
      atomicWriteFileSync(join(this.root, pathOf(checkId(o.id))), o.sealed.toString('base64'))
    }
  }
  async get(id: string): Promise<Buffer> { return Buffer.from(readFileSync(join(this.root, pathOf(checkId(id))), 'utf8'), 'base64') }
}

export type Fetch = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => Promise<{ ok: boolean; status: number; text: () => Promise<string>; json: () => Promise<unknown> }>
const must = async (r: Awaited<ReturnType<Fetch>>, what: string): Promise<unknown> => {
  if (!r.ok) throw new Error(`${what} failed (HTTP ${r.status}): ${(await r.text()).slice(0, 200)}`)
  return r.json()
}

/** A GitHub repo on the data account, through the Git Data API (one commit per backup). */
export class GitHubBackend implements Backend {
  readonly label: string
  constructor(private readonly repo: string, private readonly token: () => Promise<string>, private readonly fetchFn: Fetch, private readonly branch = 'main') {
    checkRepo(repo)
    this.label = `github:${repo}`
  }
  private async call(path: string, method = 'GET', body?: unknown): Promise<Awaited<ReturnType<Fetch>>> {
    return this.fetchFn(`https://api.github.com/repos/${this.repo}${path}`, {
      method, headers: { authorization: `Bearer ${await this.token()}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'content-type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {})
    })
  }
  private async head(): Promise<{ commit: string; tree: string } | null> {
    const r = await this.call(`/git/ref/heads/${this.branch}`)
    if (r.status === 404 || r.status === 409) return null
    const ref = (await must(r, 'read branch')) as { object: { sha: string } }
    const c = (await must(await this.call(`/git/commits/${ref.object.sha}`), 'read commit')) as { tree: { sha: string } }
    return { commit: ref.object.sha, tree: c.tree.sha }
  }
  async list(): Promise<Set<string>> {
    const h = await this.head()
    if (!h) return new Set()
    const t = (await must(await this.call(`/git/trees/${h.tree}?recursive=1`), 'list objects')) as { tree: Array<{ path: string }> }
    return new Set(t.tree.map((e) => /^objects\/[0-9a-f]{2}\/([0-9a-f]{64})\.b64$/.exec(e.path)?.[1]).filter((x): x is string => !!x))
  }
  async putMany(objects: ReadonlyArray<{ id: string; sealed: Buffer }>, message: string): Promise<void> {
    if (!objects.length) return
    const h = await this.head()
    const tree = []
    for (const o of objects) {
      const blob = (await must(await this.call('/git/blobs', 'POST', { content: o.sealed.toString('base64'), encoding: 'utf-8' }), 'upload object')) as { sha: string }
      tree.push({ path: pathOf(checkId(o.id)), mode: '100644', type: 'blob', sha: blob.sha })
    }
    const t = (await must(await this.call('/git/trees', 'POST', { tree, ...(h ? { base_tree: h.tree } : {}) }), 'write tree')) as { sha: string }
    const c = (await must(await this.call('/git/commits', 'POST', { message, tree: t.sha, parents: h ? [h.commit] : [] }), 'write commit')) as { sha: string }
    await must(h ? await this.call(`/git/refs/heads/${this.branch}`, 'PATCH', { sha: c.sha }) : await this.call('/git/refs', 'POST', { ref: `refs/heads/${this.branch}`, sha: c.sha }), 'move branch')
  }
  async get(id: string): Promise<Buffer> {
    const r = await this.fetchFn(`https://api.github.com/repos/${this.repo}/contents/${pathOf(checkId(id))}?ref=${this.branch}`, { headers: { authorization: `Bearer ${await this.token()}`, accept: 'application/vnd.github.raw+json' } })
    if (!r.ok) throw new Error(`download failed (HTTP ${r.status})`)
    return Buffer.from((await r.text()).trim(), 'base64')
  }
}

/** A private Hugging Face dataset repo, through the NDJSON commit API (text files, no LFS needed). */
export class HuggingFaceBackend implements Backend {
  readonly label: string
  constructor(private readonly repo: string, private readonly token: () => Promise<string>, private readonly fetchFn: Fetch) {
    checkRepo(repo)
    this.label = `huggingface:${repo}`
  }
  private async auth(): Promise<Record<string, string>> { return { authorization: `Bearer ${await this.token()}` } }
  async list(): Promise<Set<string>> {
    const r = await this.fetchFn(`https://huggingface.co/api/datasets/${this.repo}/tree/main/objects?recursive=true`, { headers: await this.auth() })
    if (r.status === 404) return new Set()
    const items = (await must(r, 'list objects')) as Array<{ path: string; type: string }>
    return new Set(items.map((e) => /([0-9a-f]{64})\.b64$/.exec(e.path)?.[1]).filter((x): x is string => !!x))
  }
  async putMany(objects: ReadonlyArray<{ id: string; sealed: Buffer }>, message: string): Promise<void> {
    if (!objects.length) return
    const lines = [JSON.stringify({ key: 'header', value: { summary: message } }), ...objects.map((o) => JSON.stringify({ key: 'file', value: { path: pathOf(checkId(o.id)), encoding: 'base64', content: Buffer.from(o.sealed.toString('base64')).toString('base64') } }))]
    await must(await this.fetchFn(`https://huggingface.co/api/datasets/${this.repo}/commit/main`, { method: 'POST', headers: { ...(await this.auth()), 'content-type': 'application/x-ndjson' }, body: lines.join('\n') }), 'commit objects')
  }
  async get(id: string): Promise<Buffer> {
    const r = await this.fetchFn(`https://huggingface.co/datasets/${this.repo}/resolve/main/${pathOf(checkId(id))}`, { headers: await this.auth() })
    if (!r.ok) throw new Error(`download failed (HTTP ${r.status})`)
    return Buffer.from((await r.text()).trim(), 'base64')
  }
}
