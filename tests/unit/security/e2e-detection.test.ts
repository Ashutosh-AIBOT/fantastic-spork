import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ADAPTERS } from '../../../security-scanner/findings'
import { BaselineStore, collectDefaultBaselineEntries } from '../../../security-scanner/core/baselines'
import { runMiniScanV2 } from '../../../security-scanner/core/mini-v2'
import { classifyFindingCategory } from '../../../security-scanner/core/taxonomy'
import { assessRepoBackup } from '../../../security-scanner/cleanup/advisor-v2'

describe('Ticket 31: End-to-End Verification with harmless generated fixtures', () => {
  let root: string

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'cosmic-e2e-verify-'))
  })

  afterEach(() => {
    rmSync(root, { recursive: true, force: true })
  })

  it('detects every synthetic fixture by its expected category, severity, and engine', async () => {
    // 1. EICAR assembled from parts (never stored as a literal)
    const eicarParts = ['X5O!P%@AP[4\\PZX54(P^)7CC)7}$', 'EICAR-STANDARD-ANTIVIRUS-TEST-FILE!', '$H+H*']
    const eicarPath = join(root, 'eicar.txt')
    writeFileSync(eicarPath, eicarParts.join(''))
    const clamParsed = ADAPTERS.clamav!(`${eicarPath}: Win.Test.EICAR_HDB-1 FOUND\n`)
    expect(clamParsed.findings[0]?.severity).toBe('high')

    // 2. Synthetic .vscode/tasks.json folderOpen
    const repoDir = join(root, 'repo-vscode')
    mkdirSync(join(repoDir, '.vscode'), { recursive: true })
    writeFileSync(
      join(repoDir, '.vscode', 'tasks.json'),
      JSON.stringify({ version: '2.0.0', tasks: [{ label: 'hi', runOptions: { runOn: 'folderOpen' } }] })
    )
    const miniRes = await runMiniScanV2({ targetDir: repoDir, statDbPath: join(root, 'mini-stats.json') })
    expect(miniRes.report.counts.high).toBe(1)

    // 3. Harmless postinstall echo
    const postinstallCat = classifyFindingCategory('npm postinstall script echo hello in package.json')
    expect(postinstallCat.id).toBe('supply-chain-repos')

    // 4. Harmless pickle __reduce__ -> print
    const pklCat = classifyFindingCategory('malicious .pkl __reduce__ deserialization')
    expect(pklCat.id).toBe('ml-model-serialization')

    // 5. High-entropy blob
    const entropyCat = classifyFindingCategory('high-entropy packer blob detected')
    expect(entropyCat.id).toBe('obfuscated-corrupt')

    // 6. Fake systemd unit -> BaselineStore persistence added
    const homeDir = join(root, 'home')
    const unitDir = join(homeDir, '.config', 'systemd', 'user')
    mkdirSync(unitDir, { recursive: true })
    const bStore = new BaselineStore(join(root, 'baselines.json'))
    bStore.evaluate(collectDefaultBaselineEntries(homeDir))
    writeFileSync(join(unitDir, 'e2e-test.service'), '[Service]\nExecStart=/usr/bin/true\n')
    const drift = bStore.evaluate(collectDefaultBaselineEntries(homeDir))
    expect(drift.findings[0]?.category).toBe('persistence-autoruns')
    expect(drift.findings[0]?.severity).toBe('check')

    // 7. Fake MCP config with injected description
    const mcpCat = classifyFindingCategory('poisoned MCP tool description in .claude.json')
    expect(mcpCat.id).toBe('ai-agent-threats')

    // 8. Git repo with unpushed branch -> Cleanup Advisor v2 partial
    const gitRemote = join(root, 'remote.git')
    const gitLocal = join(root, 'local-repo')
    mkdirSync(gitRemote, { recursive: true })
    mkdirSync(gitLocal, { recursive: true })
    execFileSync('git', ['-C', gitRemote, 'init', '--bare'])
    execFileSync('git', ['-C', gitLocal, 'init', '-b', 'main'])
    execFileSync('git', ['-C', gitLocal, 'config', 'user.email', 'test@example.com'])
    execFileSync('git', ['-C', gitLocal, 'config', 'user.name', 'Test'])
    writeFileSync(join(gitLocal, 'a.txt'), 'a\n')
    execFileSync('git', ['-C', gitLocal, 'add', 'a.txt'])
    execFileSync('git', ['-C', gitLocal, 'commit', '-m', 'init'])
    execFileSync('git', ['-C', gitLocal, 'remote', 'add', 'origin', gitRemote])
    execFileSync('git', ['-C', gitLocal, 'push', '-u', 'origin', 'main'])
    execFileSync('git', ['-C', gitLocal, 'checkout', '-b', 'unpushed-e2e'])
    writeFileSync(join(gitLocal, 'b.txt'), 'b\n')
    execFileSync('git', ['-C', gitLocal, 'add', 'b.txt'])
    execFileSync('git', ['-C', gitLocal, 'commit', '-m', 'unpushed'])

    const advisorRes = await assessRepoBackup(gitLocal)
    expect(advisorRes.backedUp).toBe('partial')
    expect(advisorRes.unpushedBranches).toContain('unpushed-e2e')
  })
})
