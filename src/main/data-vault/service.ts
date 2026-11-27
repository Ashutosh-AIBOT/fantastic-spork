import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type {
  VaultBackendConfig,
  VaultBackupRunResult,
  VaultConfigFile,
  VaultRestoreRunResult,
  VaultSnapshotSummary,
  VaultStatus,
  VaultVerifyRunResult
} from '../../shared/data-vault'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { GitHubBackend, HuggingFaceBackend, LocalBackend, type Backend, type Fetch } from './backends'
import { VaultKeyStore, type KeyVault } from './key-store'
import { collectVaultItems } from './sources'
import { createPrivateRepo, getGitHubToken, HfTokenStore, type ExecGhFn } from './tokens'
import { DataVault } from './vault'

export interface VaultServiceOptions {
  vaultDir: string
  userDataDir?: string
  homeDir?: string
  osVault: KeyVault
  fetchFn?: Fetch
  execGhFn?: ExecGhFn
  exportAppLogs?: () => string
  now?: () => Date
}

export class VaultService {
  private readonly keyStore: VaultKeyStore
  private readonly hfTokens: HfTokenStore
  private readonly configPath: string
  private readonly fetchFn: Fetch

  constructor(private readonly opts: VaultServiceOptions) {
    mkdirSync(opts.vaultDir, { recursive: true, mode: 0o700 })
    this.keyStore = new VaultKeyStore(opts.vaultDir, opts.osVault)
    this.hfTokens = new HfTokenStore(opts.vaultDir, opts.osVault)
    this.configPath = join(opts.vaultDir, 'config.json')
    this.fetchFn = opts.fetchFn ?? (globalThis.fetch as unknown as Fetch)
  }

  /** Main only (no IPC): the vault keys and HTTP client, for the encrypted archive packs (plan v4 §U). */
  archiveAccess(): { keys: ReturnType<VaultKeyStore['keys']>; fetch: Fetch } { return { keys: this.keyStore.keys(), fetch: this.fetchFn } }

  readConfig(): VaultConfigFile {
    if (!existsSync(this.configPath)) return { backends: [] }
    try {
      const raw = JSON.parse(readFileSync(this.configPath, 'utf8')) as Partial<VaultConfigFile>
      return {
        backends: Array.isArray(raw.backends) ? raw.backends : [],
        lastBackupAt: typeof raw.lastBackupAt === 'string' ? raw.lastBackupAt : undefined,
        lastBackupLabel: typeof raw.lastBackupLabel === 'string' ? raw.lastBackupLabel : undefined,
        lastBackupOk: typeof raw.lastBackupOk === 'boolean' ? raw.lastBackupOk : undefined,
        lastBackupNote: typeof raw.lastBackupNote === 'string' ? raw.lastBackupNote : undefined
      }
    } catch {
      return { backends: [] }
    }
  }

  private writeConfig(next: VaultConfigFile): void {
    atomicWriteFileSync(this.configPath, JSON.stringify(next, null, 2), { mode: 0o600 })
  }

  init(): { recoveryCode: string; keyId: string } {
    return this.keyStore.create()
  }

  recover(code: string): { keyId: string } {
    return this.keyStore.restoreFrom(code)
  }

  saveBackends(backends: VaultBackendConfig[]): VaultConfigFile {
    const clean = backends.map((b) => {
      if (b.type === 'github') {
        if (!/^[\w.-]+\/[\w.-]+$/.test(b.repo.trim())) throw new Error(`Invalid GitHub repo: ${b.repo}`)
        return { ...b, repo: b.repo.trim(), account: (b.account || 'yamiclaws').trim() }
      }
      if (b.type === 'huggingface') {
        if (!/^[\w.-]+\/[\w.-]+$/.test(b.repo.trim())) throw new Error(`Invalid Hugging Face repo: ${b.repo}`)
        return { ...b, repo: b.repo.trim() }
      }
      if (!b.dir.trim()) throw new Error('Local backup directory cannot be empty.')
      return { ...b, dir: b.dir.trim() }
    })
    const cfg = { ...this.readConfig(), backends: clean }
    this.writeConfig(cfg)
    return cfg
  }

  setHfToken(token: string): void {
    this.hfTokens.set(token)
  }

  async createRepo(req: { type: 'github' | 'huggingface'; repo: string; account?: string }): Promise<{ repo: string; url: string }> {
    return createPrivateRepo({
      type: req.type,
      repo: req.repo,
      account: req.account,
      hfToken: req.type === 'huggingface' ? this.hfTokens.get() : undefined,
      execFn: this.opts.execGhFn,
      fetchFn: this.fetchFn
    })
  }

  private instantiateBackends(configs: VaultBackendConfig[]): Backend[] {
    return configs.map((cfg) => {
      if (cfg.type === 'local') return new LocalBackend(cfg.dir)
      if (cfg.type === 'github') {
        return new GitHubBackend(
          cfg.repo,
          () => getGitHubToken(cfg.account || 'yamiclaws', this.opts.execGhFn),
          this.fetchFn,
          cfg.branch || 'main'
        )
      }
      return new HuggingFaceBackend(
        cfg.repo,
        async () => this.hfTokens.get(),
        this.fetchFn
      )
    })
  }

  async status(): Promise<VaultStatus> {
    const cfg = this.readConfig()
    const initialized = this.keyStore.exists()
    const keyId = initialized ? this.keyStore.keys().id : null
    const snapshotsByBackend: Record<string, VaultSnapshotSummary[]> = {}
    const backendErrors: Record<string, string> = {}

    if (initialized && cfg.backends.length > 0) {
      const keys = this.keyStore.keys()
      const backends = this.instantiateBackends(cfg.backends)
      const vault = new DataVault(keys, backends, this.opts.now)
      for (const b of backends) {
        try {
          const snaps = await vault.snapshotsOn(b)
          snapshotsByBackend[b.label] = snaps.map((s) => ({
            id: s.id,
            createdAt: s.createdAt,
            label: s.label,
            totalFiles: s.files,
            totalBytes: s.bytes,
            backend: b.label
          }))
        } catch (err) {
          snapshotsByBackend[b.label] = []
          backendErrors[b.label] = err instanceof Error ? err.message : String(err)
        }
      }
    }

    return {
      initialized,
      keyId,
      hasHfToken: this.hfTokens.has(),
      backends: cfg.backends,
      lastBackupAt: cfg.lastBackupAt,
      lastBackupLabel: cfg.lastBackupLabel,
      lastBackupOk: cfg.lastBackupOk,
      lastBackupNote: cfg.lastBackupNote,
      snapshotsByBackend,
      ...(Object.keys(backendErrors).length ? { backendErrors } : {})
    }
  }

  async listSnapshots(): Promise<VaultSnapshotSummary[]> {
    const st = await this.status()
    return Object.values(st.snapshotsByBackend).flat()
  }

  async backup(label?: string): Promise<VaultBackupRunResult> {
    const cfg = this.readConfig()
    if (!this.keyStore.exists()) throw new Error('Set up the vault key first before backing up.')
    if (cfg.backends.length === 0) throw new Error('Configure at least one backup backend first.')

    const keys = this.keyStore.keys()
    const backends = this.instantiateBackends(cfg.backends)
    const vault = new DataVault(keys, backends, this.opts.now)
    const { items, skipped } = collectVaultItems({
      userDataDir: this.opts.userDataDir,
      homeDir: this.opts.homeDir ?? homedir(),
      exportAppLogs: this.opts.exportAppLogs
    })

    try {
      const res = await vault.backup(items, label ?? 'manual')
      const totalUploaded = Object.values(res.uploaded).reduce((sum, n) => sum + n, 0)
      const nowIso = (this.opts.now ?? (() => new Date()))().toISOString()
      this.writeConfig({
        ...cfg,
        lastBackupAt: nowIso,
        lastBackupLabel: label,
        lastBackupOk: true,
        lastBackupNote: `${res.snapshot.files} file(s), ${totalUploaded} new object(s)`
      })
      return {
        ok: true,
        snapshotId: res.snapshot.id,
        filesCount: res.snapshot.files,
        skippedCount: skipped.length + res.refused.length,
        totalBytes: res.snapshot.bytes,
        redactedCount: res.redacted,
        uploadedObjects: totalUploaded,
        backends: backends.map((b) => b.label),
        errors: []
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      this.writeConfig({
        ...cfg,
        lastBackupAt: (this.opts.now ?? (() => new Date()))().toISOString(),
        lastBackupLabel: label,
        lastBackupOk: false,
        lastBackupNote: msg
      })
      return {
        ok: false,
        filesCount: items.length,
        skippedCount: skipped.length,
        totalBytes: 0,
        redactedCount: 0,
        uploadedObjects: 0,
        backends: backends.map((b) => b.label),
        errors: [msg]
      }
    }
  }

  async verify(snapshotId: string): Promise<VaultVerifyRunResult> {
    const cfg = this.readConfig()
    const keys = this.keyStore.keys()
    const vault = new DataVault(keys, this.instantiateBackends(cfg.backends), this.opts.now)
    const res = await vault.verify(snapshotId)
    return {
      snapshotId,
      ok: res.ok,
      checkedObjects: res.checked,
      missing: res.problems.filter((p) => p.toLowerCase().includes('missing')),
      corrupt: res.problems.filter((p) => !p.toLowerCase().includes('missing'))
    }
  }

  async restore(snapshotId: string, targetDir: string): Promise<VaultRestoreRunResult> {
    if (!targetDir.trim()) throw new Error('Target directory is required.')
    if (existsSync(targetDir) && readdirSync(targetDir).length > 0) {
      throw new Error('Restore target folder must be empty.')
    }
    const cfg = this.readConfig()
    const keys = this.keyStore.keys()
    const vault = new DataVault(keys, this.instantiateBackends(cfg.backends), this.opts.now)
    const res = await vault.restore(snapshotId, targetDir)
    return {
      snapshotId,
      targetDir,
      restoredFiles: res.files,
      totalBytes: res.bytes
    }
  }
}

let activeVaultService: VaultService | null = null

export function initAppVaultService(opts: VaultServiceOptions): VaultService {
  activeVaultService = new VaultService(opts)
  return activeVaultService
}

export function getAppVaultService(): VaultService | null {
  return activeVaultService
}

/** Runs a nightly backup during the morning routine when at least one backend is configured. */
export async function runNightlyVaultBackup(dateStr: string): Promise<import('../../shared/data-vault').VaultMorningSummary> {
  const svc = activeVaultService
  if (!svc) return { ran: false, ok: true, note: 'Vault not initialized' }
  const cfg = svc.readConfig()
  if (cfg.backends.length === 0) return { ran: false, ok: true, note: 'Vault not configured' }
  const res = await svc.backup(`morning-routine:${dateStr}`)
  return { ran: true, ok: res.ok, snapshotId: res.snapshotId, filesCount: res.filesCount, backends: res.backends, note: res.errors[0] }
}
