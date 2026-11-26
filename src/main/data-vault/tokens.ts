import { execFile } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { atomicWriteFileSync } from '../storage/atomic-write'
import type { Fetch } from './backends'
import type { KeyVault } from './key-store'

const execFileAsync = promisify(execFile)

export type ExecGhFn = (
  cmd: string,
  args: string[],
  env: NodeJS.ProcessEnv
) => Promise<{ stdout: string; stderr: string }>

const defaultExecGh: ExecGhFn = async (cmd, args, env) => {
  const res = await execFileAsync(cmd, args, { env, timeout: 10_000, maxBuffer: 512_000 })
  return { stdout: res.stdout, stderr: res.stderr }
}

/**
 * Fetches a GitHub token on-demand from `gh auth token --user <account>` without shell
 * and with `GITHUB_TOKEN` / `GH_TOKEN` stripped from env so it never reads an ambient token.
 */
export async function getGitHubToken(
  account: string,
  execFn: ExecGhFn = defaultExecGh
): Promise<string> {
  const cleanAccount = account.trim()
  if (!/^[\w.-]{1,64}$/.test(cleanAccount)) {
    throw new Error('Invalid GitHub account name.')
  }
  const env: NodeJS.ProcessEnv = { ...process.env }
  delete env.GITHUB_TOKEN
  delete env.GH_TOKEN
  const res = await execFn('gh', ['auth', 'token', '--user', cleanAccount], env)
  const token = res.stdout.trim()
  if (!token) {
    throw new Error(`No gh token returned for account "${cleanAccount}". Sign in with \`gh auth login\`.`)
  }
  return token
}

/**
 * Stores the Hugging Face token encrypted in `<dir>/hf.token` using OS safeStorage (KeyVault).
 * The plaintext token is never returned to the renderer.
 */
export class HfTokenStore {
  private readonly file: string
  constructor(dir: string, private readonly os: KeyVault) {
    this.file = join(dir, 'hf.token')
  }

  has(): boolean {
    return existsSync(this.file)
  }

  set(token: string): void {
    const clean = token.trim()
    if (!clean) throw new Error('Hugging Face token cannot be empty.')
    atomicWriteFileSync(this.file, this.os.encrypt(clean), { mode: 0o600 })
  }

  get(): string {
    if (!this.has()) {
      throw new Error('No Hugging Face token saved yet. Enter it in the Vault page first.')
    }
    return this.os.decrypt(readFileSync(this.file, 'utf8').trim()).trim()
  }
}

/**
 * Creates a private GitHub repository (`POST /user/repos`) or private Hugging Face dataset
 * (`POST /api/repos/create`). Must be invoked only by explicit user action in the UI.
 */
export async function createPrivateRepo(opts: {
  type: 'github' | 'huggingface'
  repo: string
  account?: string
  hfToken?: string
  execFn?: ExecGhFn
  fetchFn?: Fetch
}): Promise<{ repo: string; url: string }> {
  const fetchFn: Fetch = opts.fetchFn ?? (globalThis.fetch as unknown as Fetch)
  const parts = opts.repo.trim().split('/')
  if (parts.length !== 2 || parts.some((p) => !/^[\w.-]{1,100}$/.test(p) || p === '.' || p === '..')) {
    throw new Error('Repository must be in owner/name format.')
  }
  const [owner, name] = parts as [string, string]

  if (opts.type === 'github') {
    const account = opts.account?.trim() || owner
    const token = await getGitHubToken(account, opts.execFn)
    const r = await fetchFn('https://api.github.com/user/repos', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
        'content-type': 'application/json'
      },
      body: JSON.stringify({ name, private: true, auto_init: false })
    })
    if (!r.ok) {
      throw new Error(`GitHub create repo failed (HTTP ${r.status}): ${(await r.text()).slice(0, 200)}`)
    }
    return { repo: `${owner}/${name}`, url: `https://github.com/${owner}/${name}` }
  }

  const token = opts.hfToken?.trim()
  if (!token) throw new Error('Hugging Face token is required to create a dataset.')
  const r = await fetchFn('https://huggingface.co/api/repos/create', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json'
    },
    body: JSON.stringify({ name, organization: owner, type: 'dataset', private: true })
  })
  if (!r.ok) {
    throw new Error(`Hugging Face create dataset failed (HTTP ${r.status}): ${(await r.text()).slice(0, 200)}`)
  }
  return { repo: `${owner}/${name}`, url: `https://huggingface.co/datasets/${owner}/${name}` }
}
