import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { createReadStream, createWriteStream, existsSync, mkdirSync, renameSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { MODELS, RUNTIME, type LocalModelId, type ModelArtifact, type RuntimeArtifact } from './catalog'

export interface InstallProgress { what: string; done: number; total: number }
export type Extract = (archive: string, intoDir: string) => Promise<void>

/** `tar -xzf` into an empty folder; owner/permissions of the archive are not kept. */
const tarExtract: Extract = (archive, intoDir) => new Promise((resolve, reject) => {
  execFile('tar', ['-xzf', archive, '-C', intoDir, '--no-same-owner', '--no-same-permissions'], { timeout: 120_000 }, (err) => (err ? reject(err) : resolve()))
})

export async function sha256File(file: string): Promise<string> {
  const h = createHash('sha256')
  await pipeline(createReadStream(file), h)
  return h.digest('hex')
}

interface InstallerDeps { fetch?: typeof fetch; extract?: Extract; runtime?: RuntimeArtifact; models?: Readonly<Record<LocalModelId, ModelArtifact>> }

/**
 * Downloads the local model only when you ask (plan v4 §T): nothing is on disk before that. Downloads resume after a
 * break, are checked against the pinned SHA-256 (a mismatch deletes the file), and land in the work folder's
 * `40-models` so they are easy to see and delete. Nothing downloaded is run before it matched its hash.
 */
export class LocalInstaller {
  private readonly fetchFn: typeof fetch
  private readonly extract: Extract
  readonly runtime: RuntimeArtifact
  readonly models: Readonly<Record<LocalModelId, ModelArtifact>>
  progress: InstallProgress | null = null
  private busy: Promise<void> | null = null

  constructor(readonly dir: string, deps: InstallerDeps = {}) {
    this.fetchFn = deps.fetch ?? fetch
    this.extract = deps.extract ?? tarExtract
    this.runtime = deps.runtime ?? RUNTIME
    this.models = deps.models ?? MODELS
  }

  runtimeDir(): string { return join(this.dir, 'runtime', this.runtime.dir) }
  serverBin(): string { return join(this.runtimeDir(), this.runtime.bin) }
  modelFile(id: LocalModelId): string { return join(this.dir, this.models[id].file) }
  runtimeReady(): boolean { return existsSync(this.serverBin()) }
  modelReady(id: LocalModelId): boolean { return existsSync(this.modelFile(id)) }
  installedModels(): LocalModelId[] { return (Object.keys(this.models) as LocalModelId[]).filter((id) => this.modelReady(id)) }
  /** Bytes used on disk by the runtime and the models. */
  diskBytes(): number {
    const size = (f: string): number => { try { return statSync(f).size } catch { return 0 } }
    return (this.runtimeReady() ? this.runtime.size : 0) + this.installedModels().reduce((n, id) => n + size(this.modelFile(id)), 0)
  }

  /** Downloads `url` to `file`, resuming a `.part`, then checks the hash. */
  private async download(what: string, url: string, file: string, sha256: string, size: number): Promise<void> {
    const part = `${file}.part`
    let have = existsSync(part) ? statSync(part).size : 0
    if (have > size) { rmSync(part, { force: true }); have = 0 }
    this.progress = { what, done: have, total: size }
    if (have < size) {
      const res = await this.fetchFn(url, { headers: have ? { Range: `bytes=${have}-` } : {}, redirect: 'follow' })
      if (!res.ok || !res.body) throw new Error(`Download of ${what} failed (HTTP ${res.status}).`)
      const resumed = res.status === 206
      if (!resumed) have = 0
      const out = createWriteStream(part, { flags: resumed ? 'a' : 'w', mode: 0o600 })
      const body = Readable.fromWeb(res.body as never)
      body.on('data', (c: Buffer) => { have += c.length; this.progress = { what, done: have, total: size } })
      await pipeline(body, out)
    }
    const got = await sha256File(part)
    if (got !== sha256) { rmSync(part, { force: true }); throw new Error(`${what} did not match its pinned checksum, so it was deleted and not installed.`) }
    renameSync(part, file)
  }

  /** Installs the runtime (once) and one model. One install at a time. */
  async install(id: LocalModelId): Promise<void> {
    if (this.busy) return this.busy
    this.busy = (async () => {
      mkdirSync(this.dir, { recursive: true, mode: 0o700 })
      if (!this.runtimeReady()) {
        const archive = join(this.dir, `llama-${this.runtime.tag}.tar.gz`)
        await this.download('the llama.cpp runtime', this.runtime.url, archive, this.runtime.sha256, this.runtime.size)
        const into = join(this.dir, 'runtime')
        rmSync(into, { recursive: true, force: true }); mkdirSync(into, { recursive: true, mode: 0o700 })
        try { await this.extract(archive, into) } finally { rmSync(archive, { force: true }) }
        if (!this.runtimeReady()) throw new Error('The runtime archive did not contain llama-server.')
      }
      const m = this.models[id]
      if (!this.modelReady(id)) await this.download(m.label, m.url, this.modelFile(id), m.sha256, m.size)
    })()
    try { await this.busy } finally { this.busy = null; this.progress = null }
  }

  /** Deletes a model, or everything (runtime + models) to free the disk. */
  remove(id?: LocalModelId): void {
    if (id) { rmSync(this.modelFile(id), { force: true }); rmSync(`${this.modelFile(id)}.part`, { force: true }); return }
    rmSync(join(this.dir, 'runtime'), { recursive: true, force: true })
    for (const m of Object.values(this.models)) { rmSync(join(this.dir, m.file), { force: true }); rmSync(join(this.dir, `${m.file}.part`), { force: true }) }
  }
}
