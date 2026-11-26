import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Fetch, KeyVault } from '../../../src/main/data-vault'
import {
  VaultService,
  collectVaultItems,
  getGitHubToken
} from '../../../src/main/data-vault'
import { cardTools } from '../../../src/main/card-control/build'
import { runMorningRoutine } from '../../../src/main/laptop/morning-routine'
import type { CardControlDeps } from '../../../src/main/card-control/deps'

function makeFakeOsVault(): KeyVault {
  return {
    encrypt: (plain) => `enc:${Buffer.from(plain, 'utf8').toString('base64')}`,
    decrypt: (cipher) => {
      if (!cipher.startsWith('enc:')) throw new Error('invalid cipher')
      return Buffer.from(cipher.slice(4), 'base64').toString('utf8')
    }
  }
}

function makeFakeRemoteFetch(): Fetch {
  const ghFiles = new Map<string, string>()
  const ghBlobs = new Map<string, string>()
  const hfFiles = new Map<string, string>()

  return async (url, init) => {
    const method = init?.method ?? 'GET'
    const jsonRes = (data: unknown, status = 200) => ({
      ok: status >= 200 && status < 300,
      status,
      text: async () => JSON.stringify(data),
      json: async () => data
    })

    if (url === 'https://api.github.com/user/repos' && method === 'POST') {
      return jsonRes({ full_name: 'yamiclaws/cosmic-vault', private: true }, 201)
    }
    if (url === 'https://huggingface.co/api/repos/create' && method === 'POST') {
      return jsonRes({ url: 'https://huggingface.co/datasets/yamiclaws/cosmic-vault' }, 200)
    }

    if (url.startsWith('https://api.github.com/repos/')) {
      if (url.includes('/git/ref/heads/')) {
        if (ghFiles.size === 0) return jsonRes({ message: 'Not Found' }, 404)
        return jsonRes({ object: { sha: 'commit-1' } })
      }
      if (url.includes('/git/commits/')) return jsonRes({ tree: { sha: 'tree-1' } })
      if (url.includes('/git/trees/')) {
        return jsonRes({ tree: [...ghFiles.keys()].map((path) => ({ path })) })
      }
      if (url.includes('/git/blobs') && method === 'POST') {
        const body = JSON.parse(init?.body ?? '{}') as { content: string }
        const sha = `blob-${ghBlobs.size + 1}`
        ghBlobs.set(sha, body.content)
        return jsonRes({ sha }, 201)
      }
      if (url.includes('/git/trees') && method === 'POST') {
        const body = JSON.parse(init?.body ?? '{}') as { tree: Array<{ path: string; sha: string }> }
        for (const entry of body.tree) ghFiles.set(entry.path, ghBlobs.get(entry.sha) ?? '')
        return jsonRes({ sha: 'tree-next' }, 201)
      }
      if (url.includes('/git/commits') && method === 'POST') return jsonRes({ sha: 'commit-next' }, 201)
      if (url.includes('/git/refs') && (method === 'POST' || method === 'PATCH')) return jsonRes({ ref: 'refs/heads/main' }, 200)
      if (url.includes('/contents/')) {
        const path = url.split('/contents/')[1]!.split('?')[0]!
        const content = ghFiles.get(path)
        if (!content) return jsonRes({ message: 'Not Found' }, 404)
        return { ok: true, status: 200, text: async () => content, json: async () => ({}) }
      }
    }

    if (url.startsWith('https://huggingface.co/')) {
      if (url.includes('/tree/main/objects')) {
        if (hfFiles.size === 0) return jsonRes({ error: 'Not found' }, 404)
        return jsonRes([...hfFiles.keys()].map((path) => ({ path, type: 'file' })))
      }
      if (url.includes('/commit/main') && method === 'POST') {
        const lines = (init?.body ?? '').split('\n').filter(Boolean).map((l) => JSON.parse(l) as { key: string; value: { path?: string; content?: string } })
        for (const l of lines) {
          if (l.key === 'file' && l.value.path && l.value.content) {
            hfFiles.set(l.value.path, Buffer.from(l.value.content, 'base64').toString('utf8'))
          }
        }
        return jsonRes({ success: true })
      }
      if (url.includes('/resolve/main/')) {
        const path = url.split('/resolve/main/')[1]!
        const content = hfFiles.get(path)
        if (!content) return jsonRes({ error: 'Not found' }, 404)
        return { ok: true, status: 200, text: async () => content, json: async () => ({}) }
      }
    }

    return jsonRes({ error: `Unhandled mock URL: ${method} ${url}` }, 500)
  }
}

describe('P5 Data Vault service, sources safety, agent tools & morning routine', () => {
  let root: string

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'cosmic-vault-p5-'))
  })

  afterEach(() => {
    rmSync(root, { recursive: true, force: true })
  })

  it('fetches GitHub token from gh auth token with GITHUB_TOKEN and GH_TOKEN stripped', async () => {
    let seenEnv: NodeJS.ProcessEnv | undefined
    const prevGh = process.env.GH_TOKEN
    const prevGithub = process.env.GITHUB_TOKEN
    process.env.GH_TOKEN = 'ambient-gh'
    process.env.GITHUB_TOKEN = 'ambient-github'
    try {
      const token = await getGitHubToken('yamiclaws', async (_cmd, args, env) => {
        expect(args).toEqual(['auth', 'token', '--user', 'yamiclaws'])
        seenEnv = env
        return { stdout: 'gho_yamiclaws_secret\n', stderr: '' }
      })
      expect(token).toBe('gho_yamiclaws_secret')
      expect(seenEnv?.GH_TOKEN).toBeUndefined()
      expect(seenEnv?.GITHUB_TOKEN).toBeUndefined()
    } finally {
      if (prevGh === undefined) delete process.env.GH_TOKEN
      else process.env.GH_TOKEN = prevGh
      if (prevGithub === undefined) delete process.env.GITHUB_TOKEN
      else process.env.GITHUB_TOKEN = prevGithub
    }
  })

  it('never reads .env, .ssh, .gnupg, quarantine, or trash paths when collecting sources', () => {
    const userDataDir = join(root, 'userData')
    const homeDir = join(root, 'home')

    mkdirSync(join(userDataDir, 'card-activity'), { recursive: true })
    writeFileSync(join(userDataDir, 'card-activity', '2026-11-27.jsonl'), '{"kind":"open"}\n')
    writeFileSync(join(userDataDir, 'card-activity', '.env'), 'SECRET=should_never_leave')
    writeFileSync(join(userDataDir, 'people.json'), '{"people":[]}')
    writeFileSync(join(userDataDir, 'person-data.json'), '{"entries":[]}')

    mkdirSync(join(homeDir, '.cosmic-security', 'scan-reports'), { recursive: true })
    mkdirSync(join(homeDir, '.cosmic-security', 'quarantine'), { recursive: true })
    mkdirSync(join(homeDir, '.cosmic-security', 'trash'), { recursive: true })
    mkdirSync(join(homeDir, '.cosmic-security', '.ssh'), { recursive: true })
    writeFileSync(join(homeDir, '.cosmic-security', 'scan-reports', 'mini.json'), '{"ok":true}')
    writeFileSync(join(homeDir, '.cosmic-security', 'quarantine', 'malware.bin'), 'bad')
    writeFileSync(join(homeDir, '.cosmic-security', 'trash', 'old.txt'), 'trashed')
    writeFileSync(join(homeDir, '.cosmic-security', '.ssh', 'id_rsa'), 'PRIVATE KEY')

    const { items, skipped } = collectVaultItems({
      userDataDir,
      homeDir,
      exportAppLogs: () => '[info] app started\n'
    })

    const paths = items.map((i) => i.path)
    expect(paths).toContain('card-activity/2026-11-27.jsonl')
    expect(paths).toContain('people/people.json')
    expect(paths).toContain('people/person-data.json')
    expect(paths).toContain('cosmic-security/scan-reports/mini.json')
    expect(paths).toContain('app-logs/cosmic.log')

    for (const forbidden of ['.env', 'id_rsa', 'malware.bin', 'old.txt']) {
      expect(paths.some((p) => p.includes(forbidden))).toBe(false)
    }
    expect(skipped.length).toBeGreaterThanOrEqual(4)
  })

  it('initializes key, stores config without secrets, backs up, verifies, and restores via fake fetch', async () => {
    const vaultDir = join(root, 'data-vault')
    const userDataDir = join(root, 'userData')
    const homeDir = join(root, 'home')
    const restoreDir = join(root, 'restored')
    mkdirSync(join(userDataDir, 'card-activity'), { recursive: true })
    mkdirSync(restoreDir, { recursive: true })
    writeFileSync(join(userDataDir, 'card-activity', 'log.jsonl'), '{"event":"click"}\n')

    const osVault = makeFakeOsVault()
    const fetchFn = makeFakeRemoteFetch()
    const execGhFn = vi.fn().mockResolvedValue({ stdout: 'gho_test_token', stderr: '' })

    const svc = new VaultService({
      vaultDir,
      userDataDir,
      homeDir,
      osVault,
      fetchFn,
      execGhFn,
      exportAppLogs: () => 'log-line-1'
    })

    const { recoveryCode, keyId } = svc.init()
    expect(recoveryCode).toBeTruthy()
    expect(keyId).toBeTruthy()

    svc.setHfToken('hf_secret_abc')
    svc.saveBackends([
      { id: 'gh', type: 'github', repo: 'yamiclaws/cosmic-vault', account: 'yamiclaws' },
      { id: 'hf', type: 'huggingface', repo: 'yamiclaws/cosmic-vault' }
    ])

    const rawConfig = readFileSync(join(vaultDir, 'config.json'), 'utf8')
    expect(rawConfig).not.toContain('hf_secret_abc')
    expect(rawConfig).not.toContain('gho_test_token')

    const ghCreated = await svc.createRepo({ type: 'github', repo: 'yamiclaws/cosmic-vault', account: 'yamiclaws' })
    expect(ghCreated.repo).toBe('yamiclaws/cosmic-vault')
    const hfCreated = await svc.createRepo({ type: 'huggingface', repo: 'yamiclaws/cosmic-vault' })
    expect(hfCreated.repo).toBe('yamiclaws/cosmic-vault')

    const backupRes = await svc.backup('p5-test')
    expect(backupRes.ok).toBe(true)
    expect(backupRes.snapshotId).toBeTruthy()
    expect(backupRes.filesCount).toBe(2)

    const status = await svc.status()
    expect(status.initialized).toBe(true)
    expect(status.hasHfToken).toBe(true)
    expect(status.snapshotsByBackend['github:yamiclaws/cosmic-vault']?.length).toBe(1)
    expect(status.snapshotsByBackend['huggingface:yamiclaws/cosmic-vault']?.length).toBe(1)

    const verifyRes = await svc.verify(backupRes.snapshotId!)
    expect(verifyRes.ok).toBe(true)

    const restoreRes = await svc.restore(backupRes.snapshotId!, restoreDir)
    expect(restoreRes.restoredFiles).toBe(2)
    expect(readFileSync(join(restoreDir, 'card-activity', 'log.jsonl'), 'utf8')).toBe('{"event":"click"}\n')

    // Recover on a second laptop
    const vaultDir2 = join(root, 'data-vault-2')
    const svc2 = new VaultService({ vaultDir: vaultDir2, osVault })
    const recovered = svc2.recover(recoveryCode)
    expect(recovered.keyId).toBe(keyId)
  })

  it('exposes only vault_status, vault_list_snapshots, vault_backup, vault_verify agent tools (no restore/token tools)', () => {
    const tools = cardTools({ vault: { status: async () => ({}), listSnapshots: async () => [], backup: async () => ({}), verify: async () => ({}) } } as unknown as CardControlDeps, () => ({ pending: [], history: [] }))
    const vaultToolNames = tools.map((t) => t.name).filter((n) => n.startsWith('vault_'))
    expect(vaultToolNames).toEqual(['vault_status', 'vault_list_snapshots', 'vault_backup', 'vault_verify'])
  })

  it('records nightly vault backup inside morning routine report', async () => {
    const homeDir = join(root, 'home-morning')
    const reportsDir = join(root, 'reports')
    mkdirSync(homeDir, { recursive: true })
    const report = await runMorningRoutine({
      force: true,
      homeDir,
      reportsDir,
      scanReposFn: async () => [],
      miniScanFn: async () => ({
        at: Date.now(),
        mode: 'mini',
        durationMs: 10,
        exitCode: 0,
        memAvailableMiB: 8192,
        clamavRan: false,
        iocFileUsed: null,
        suppressedAllowlistCount: 0,
        counts: { critical: 0, high: 0, check: 0, login: 0, info: 0 },
        findings: [],
        toolsRun: []
      }),
      cleanupPlanFn: async () => ({
        at: Date.now(),
        repos: [],
        reclaimable: [],
        safeReposCount: 0,
        totalSafeReposBytes: 0,
        totalReclaimableBytes: 0
      }),
      purgeTrashFn: () => 0,
      vaultBackupFn: async () => ({ ran: true, ok: true, snapshotId: 'snap-1', filesCount: 5, backends: ['github:yamiclaws/cosmic-vault'] })
    })
    expect(report.vaultBackup).toEqual({
      ran: true,
      ok: true,
      snapshotId: 'snap-1',
      filesCount: 5,
      backends: ['github:yamiclaws/cosmic-vault']
    })
  })
})
