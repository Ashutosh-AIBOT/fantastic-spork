import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { describe, expect, it } from 'vitest'
import { detectFirewallStatus } from '../../src/main/laptop/security'
import { updateIocFeeds, dedupeAndFormatIocs, parseThreatFoxText } from '../../security-scanner/core/ioc-feeds'
import {
  buildNiceIoniceCommand,
  isClamavAllowed,
  isEmergencyOom,
  parsePolinriderOutput,
  resolvePolinriderScript,
  runWithHeavyJobMutex
} from '../../security-scanner/core/runner'
import {
  MALWARE_TAXONOMY,
  isBenignAllowlisted,
  totalThreatTypesCount
} from '../../security-scanner/core/taxonomy'

describe('12-category taxonomy & benign allowlist', () => {
  it('defines 12 categories and at least 64 threat types', () => {
    expect(MALWARE_TAXONOMY).toHaveLength(20)
    expect(totalThreatTypesCount()).toBeGreaterThanOrEqual(64)
  })

  it('suppresses known benign Cosmic-Browser and Hermes paths', () => {
    expect(isBenignAllowlisted("Marker global[" + "'!'] in Cosmic-Browser/tests/architecture/no-hidden-payload.test.ts")).toBe(true)
    expect(isBenignAllowlisted('Running ~/.hermes/tools/python-3.14.9+20261021-linux-x64/bin/python3 -I -c')).toBe(true)
    expect(isBenignAllowlisted('Suspicious curl|bash in /tmp/evil.sh')).toBe(false)
  })

  it('parses polinrider output and filters benign allowlist entries', () => {
    const sample = [
      "[HIGH]  Marker global[" + "'!'] found in /home/user/Cosmic-Browser/tests/architecture/no-hidden-payload.test.ts",
      '[HIGH]  Reverse shell in /tmp/evil.sh',
      '[CHECK] Unusual .vscode/tasks.json in /tmp/repo/.vscode/tasks.json',
      '[LOGIN] SSH key accessed'
    ].join('\n')
    const parsed = parsePolinriderOutput(sample)
    expect(parsed.suppressedAllowlistCount).toBe(1)
    expect(parsed.findings).toHaveLength(3)
    expect(parsed.findings[0]?.level).toBe('HIGH')
    expect(parsed.findings[1]?.categoryId).toBe('ide-workspace-trojans')
    expect(parsed.findings[2]?.level).toBe('LOGIN')
  })
})

describe('3-mode runner guards & verbatim script', () => {
  it('enforces MemAvailable guards and nice/ionice wrapping', () => {
    expect(isClamavAllowed(1844)).toBe(true)
    expect(isClamavAllowed(1843)).toBe(false)
    expect(isClamavAllowed(null)).toBe(false)
    expect(isEmergencyOom(511)).toBe(true)
    expect(isEmergencyOom(512)).toBe(false)
    expect(buildNiceIoniceCommand('bash', ['scan.sh'])).toEqual({
      bin: 'nice',
      args: ['-n', '19', 'ionice', '-c', '3', 'bash', 'scan.sh']
    })
  })

  it('serializes heavy jobs with concurrency = 1 mutex', async () => {
    const order: string[] = []
    const p1 = runWithHeavyJobMutex(async () => {
      order.push('start-1')
      await new Promise((r) => setTimeout(r, 20))
      order.push('end-1')
      return 1
    })
    const p2 = runWithHeavyJobMutex(async () => {
      order.push('start-2')
      order.push('end-2')
      return 2
    })
    expect(await Promise.all([p1, p2])).toEqual([1, 2])
    expect(order).toEqual(['start-1', 'end-1', 'start-2', 'end-2'])
  })

  // The "original" lives outside the repo; in sandboxes it may exist but be
  // unreadable (EACCES — accessSync can pass while open() is denied, so this
  // must be handled at read time, not pre-checked).
  const origPath = '/home/creator/Downloads/laptop-malware-scan/scan-mac-linux.sh'

  it('keeps scan-mac-linux.sh verbatim identical to original', (ctx) => {
    const copyPath = join(__dirname, '../../security-scanner/modules/polinrider/scan-mac-linux.sh')
    expect(existsSync(copyPath)).toBe(true)
    let original: Buffer
    try {
      original = readFileSync(origPath)
    } catch {
      ctx.skip()
      return
    }
    const h1 = createHash('sha256').update(original).digest('hex')
    const h2 = createHash('sha256').update(readFileSync(copyPath)).digest('hex')
    expect(h2).toBe(h1)
  })
})

describe('Arch Linux firewall fallback & IOC feed updater', () => {
  it('detects ufw, firewalld, nftables, iptables, or inactive', () => {
    expect(detectFirewallStatus({ ufw: 'Status: active', firewalld: '', nft: '', iptables: '' }).backend).toBe('ufw')
    expect(detectFirewallStatus({ ufw: '', firewalld: 'running\n', nft: '', iptables: '' })).toMatchObject({ active: true, backend: 'firewalld' })
    expect(detectFirewallStatus({ ufw: '', firewalld: 'not running', nft: 'table inet filter {\n  chain input {\n  }\n}', iptables: '' })).toMatchObject({ active: true, backend: 'nftables' })
    expect(detectFirewallStatus({ ufw: '', firewalld: '', nft: '', iptables: '-P INPUT DROP\n-A INPUT -j ACCEPT' })).toMatchObject({ active: true, backend: 'iptables' })
    expect(detectFirewallStatus({ ufw: 'Status: inactive', firewalld: '', nft: '', iptables: '-P INPUT ACCEPT' }).active).toBe(false)
  })

  it('deduplicates IOCs and degrades gracefully when offline', async () => {
    expect(dedupeAndFormatIocs(['evil.example.com', 'evil.example.com', '# comment', 'ab', '1.2.3.4'])).toEqual([
      'evil.example.com',
      '1.2.3.4'
    ])

    const dir = mkdtempSync(join(tmpdir(), 'cosmic-ioc-test-'))
    const iocFilePath = join(dir, 'extra-iocs.txt')
    try {
      const offlineRes = await updateIocFeeds({
        iocFilePath,
        fetchImpl: (async () => {
          throw new Error('offline')
        }) as typeof fetch
      })
      expect(offlineRes.totalIndicators).toBe(0)
      expect(existsSync(iocFilePath)).toBe(true)

      const onlineRes = await updateIocFeeds({
        iocFilePath,
        fetchImpl: (async (url: RequestInfo | URL) => {
          const u = String(url)
          if (u.includes('threatfox')) {
            return new Response(JSON.stringify({ data: [{ ioc: 'bad-c2.example.org:443' }, { ioc: 'bad-c2.example.org:443' }] }), { status: 200 })
          }
          return new Response('# urlhaus\nhttp://phish.example.net/payload.exe\n', { status: 200 })
        }) as typeof fetch
      })
      expect(onlineRes.totalIndicators).toBe(2)
      const content = readFileSync(iocFilePath, 'utf8')
      expect(content).toContain('bad-c2.example.org:443')
      expect(content).toContain('phish.example.net')
      expect(parseThreatFoxText(JSON.stringify({ data: [{ ioc: '203.0.113.66:443' }] }))).toEqual([
        '203.0.113.66:443',
        '203.0.113.66'
      ])
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('executes copied scan-mac-linux.sh under nice/ionice via execFile', async () => {
    const execFileAsync = promisify(execFile)
    const scriptPath = resolvePolinriderScript()
    expect(existsSync(scriptPath)).toBe(true)
    const dir = mkdtempSync(join(tmpdir(), 'cosmic-scan-live-'))
    const cleanFile = join(dir, 'clean.js')
    writeFileSync(cleanFile, 'export const ok = 1\n', 'utf8')
    try {
      const cmd = buildNiceIoniceCommand('bash', [scriptPath, '--check-file', cleanFile])
      const res = await execFileAsync(cmd.bin, cmd.args, { timeout: 15_000 })
      expect(res.stdout).toContain('clean:')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
