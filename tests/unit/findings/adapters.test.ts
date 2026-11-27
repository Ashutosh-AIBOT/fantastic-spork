import { describe, expect, it } from 'vitest'
import { ADAPTERS, parseChkrootkit, parseClamav, parseDefender, parseGitleaks, parseGuarddog, parseLynis, parseOsv, parsePacmanQkk, parsePolinrider, parseRkhunter, parseTrivy, parseYara } from '../../../security-scanner/findings'
import { toolById } from '../../../security-scanner/tools/registry'

const GH = 'ghp_' + 'Z'.repeat(36)

describe('text adapters', () => {
  it('PolinRider: files, branches and process lines, with the right target kind', () => {
    const r = parsePolinrider([
      '== 2. Code folders ==',
      "[HIGH]  /home/u/app/tests/no-payload.test.ts: malware marker found",
      '[HIGH]  /home/u/Orbit (branch agentcoders): Building-cosmic/eslint.config.mjs has hidden malware code',
      '[HIGH]  python is running packed inline code:    5995 ?  /opt/py -I -c import os',
      '[CHECK] 1 item(s) in /etc/cron.d start automatically and run a script.',
      '[LOGIN] GitHub CLI: Logged in to github.com account someone (keyring)',
      '        code files checked: 801097'
    ].join('\n'))
    expect(r.findings.map((f) => [f.severity, f.target.kind])).toEqual([['high', 'file'], ['high', 'branch'], ['high', 'system'], ['check', 'system'], ['info', 'system']])
    expect(r.findings[1]!.target.ref).toBe('/home/u/Orbit@agentcoders:Building-cosmic/eslint.config.mjs')
    expect(r.findings[1]!.category).toBe('ide-workspace-trojans')
  })
  it('PolinRider: a new auto-start item changes the id even past 120 characters, so an allowed line never hides it', () => {
    const line = (items: string): string => `[CHECK] 2 item(s) in /home/creator/.config/systemd/user start automatically and run a script. Make sure you know each one: ${items}`
    const id = (items: string): string => parsePolinrider(line(items)).findings[0]!.id
    expect(id('openclaw-gateway.service openclaw-gateway.service.bak')).toBe(id('openclaw-gateway.service openclaw-gateway.service.bak'))
    expect(id('openclaw-gateway.service openclaw-gateway.service.bak')).not.toBe(id('openclaw-gateway.service evil.service'))
  })

  it('ClamAV, YARA (with severity meta), rkhunter, chkrootkit, Lynis and pacman -Qkk', () => {
    expect(parseClamav('/tmp/x/eicar.com: Win.Test.EICAR_HDB-1 FOUND\n/tmp/x/ok.txt: OK\n/tmp/a.exe: PUA.Win.Packer.Upx-1 FOUND\n----------- SCAN SUMMARY -----------').findings.map((f) => [f.target.ref, f.severity])).toEqual([['/tmp/x/eicar.com', 'high'], ['/tmp/a.exe', 'medium']])
    expect(parseYara('XMRig_Miner [author="x",severity="critical"] /home/u/.cache/kworker\nnot a hit line\nSUSP_Base64 /home/u/a.js').findings.map((f) => [f.ruleId, f.severity, f.target.ref])).toEqual([['XMRig_Miner', 'critical', '/home/u/.cache/kworker'], ['SUSP_Base64', 'high', '/home/u/a.js']])
    const rk = parseRkhunter('Warning: The file properties have changed:\n         File: /usr/bin/ls\n         Current hash: abc\nWarning: Hidden directory found: /dev/.udev\n')
    expect(rk.findings.map((f) => [f.target.ref, f.severity])).toEqual([['/usr/bin/ls', 'check'], ['/dev/.udev', 'high']])
    expect(parseChkrootkit("Checking `ls'... not infected\nChecking `bindshell'... INFECTED\nSearching for Suckit rootkit... Warning: /sbin/init INFECTED").findings.map((f) => f.target.ref)).toEqual(['bindshell', '/sbin/init'])
    expect(parseLynis('warning[]=FIRE-4512|iptables module(s) loaded, but no rules active|-|-|\nsuggestion[]=AUTH-9230|Configure password hashing|-|-|').findings.map((f) => [f.ruleId, f.category])).toEqual([['FIRE-4512', 'network-dns']])
    expect(parsePacmanQkk('warning: coreutils: /usr/bin/ls (SHA256 checksum mismatch)\nwarning: filesystem: /etc/hosts (Modification time mismatch)\ncoreutils: 1 total files, 1 altered file').findings.map((f) => [f.target.ref, f.severity])).toEqual([['/usr/bin/ls', 'high'], ['/etc/hosts', 'low']])
  })
})

describe('JSON adapters', () => {
  it('OSV: malicious packages are critical, others by CVSS', () => {
    const json = JSON.stringify({ results: [{ source: { path: '/p/package-lock.json' }, packages: [{ package: { name: 'evil-pkg', version: '1.0.0', ecosystem: 'npm' }, vulnerabilities: [{ id: 'MAL-2025-1234', summary: 'Malicious code' }, { id: 'GHSA-xxxx', summary: 'ReDoS' }], groups: [{ ids: ['GHSA-xxxx'], max_severity: '7.5' }] }] }] })
    expect(parseOsv(json).findings.map((f) => [f.ruleId, f.severity, f.target.ref])).toEqual([['MAL-2025-1234', 'critical', 'npm:evil-pkg@1.0.0'], ['GHSA-xxxx', 'high', 'npm:evil-pkg@1.0.0']])
  })
  it('GuardDog: only rules that hit', () => {
    const json = JSON.stringify({ package: 'left-pad', issues: 1, results: { 'npm-install-script': [{ location: 'package.json', message: 'postinstall runs curl' }], 'typosquatting': null, 'shady-links': {} } })
    expect(parseGuarddog(json).findings.map((f) => [f.ruleId, f.severity])).toEqual([['npm-install-script', 'high']])
  })
  it('Gitleaks: keeps where, never the secret', () => {
    const r = parseGitleaks(JSON.stringify([{ RuleID: 'github-pat', Description: 'GitHub PAT', File: 'src/a.ts', StartLine: 3, Secret: GH, Match: `token=${GH}`, Commit: 'abcdef1234' }]))
    expect(r.findings[0]).toMatchObject({ severity: 'high', target: { kind: 'file', ref: 'src/a.ts' }, title: 'GitHub PAT in src/a.ts:3 (commit abcdef12)' })
    expect(JSON.stringify(r.findings)).not.toContain(GH)
  })
  it('Trivy: vulnerabilities, secrets and misconfigurations', () => {
    const json = JSON.stringify({ Results: [{ Target: 'Dockerfile', Vulnerabilities: [{ VulnerabilityID: 'CVE-1', PkgName: 'openssl', InstalledVersion: '3.0', Severity: 'CRITICAL', Title: 'x' }], Secrets: [{ RuleID: 'aws-key', Title: 'AWS key', Severity: 'HIGH', StartLine: 2 }], Misconfigurations: [{ ID: 'DS002', Title: 'root user', Severity: 'MEDIUM', Message: 'runs as root' }] }] })
    expect(parseTrivy(json).findings.map((f) => [f.ruleId, f.severity, f.category])).toEqual([['CVE-1', 'critical', 'supply-chain'], ['aws-key', 'high', 'infostealers'], ['DS002', 'medium', 'container-escape']])
  })
  it('Defender: one finding per resource; removed threats are medium', () => {
    const json = JSON.stringify([{ ThreatID: 2147519003, ThreatName: 'Virus:DOS/EICAR_Test_File', Resources: ['file:_C:\\Users\\u\\eicar.com'], ActionSuccess: true }, { ThreatID: 5, Resources: 'file:_C:\\bad.exe' }])
    expect(parseDefender(json).findings.map((f) => [f.target.ref, f.severity])).toEqual([['C:\\Users\\u\\eicar.com', 'medium'], ['C:\\bad.exe', 'high']])
  })
})

describe('every adapter', () => {
  it('is wired to a real registry tool', () => {
    expect(Object.keys(ADAPTERS).filter((id) => !toolById(id))).toEqual([])
  })
  it('survives empty, garbage and binary output without throwing', () => {
    for (const [id, parse] of Object.entries(ADAPTERS)) for (const junk of ['', '{not json', '\u0000\u0001\u0002', 'x'.repeat(100_000), '[1,2,null,"a"]', 'null']) {
      const r = parse(junk)
      expect(Array.isArray(r.findings), id).toBe(true)
    }
    expect(parseGitleaks('{oops').error).toContain('not JSON')
  })
  it('masks credentials that tools print in their evidence', () => {
    expect(parseYara(`Rule_X /tmp/token=${GH}`).findings[0]!.evidence).not.toContain(GH)
  })
})

import { classifyFindingCategory } from '../../../security-scanner/core/taxonomy'
describe('category guessing', () => {
  it('matches whole words: a home folder named "creator" is not "tor", a commit hash is not a miner port', () => {
    expect(classifyFindingCategory("/home/creator/repo (branch x): .gitignore lists the worm's files").id).not.toBe('network-c2-exfil')
    expect(classifyFindingCategory('commit 34444abc rewritten').id).not.toBe('cryptominers')
    expect(classifyFindingCategory('outbound connection through Tor to a C2 beacon').id).toBe('network-c2-exfil')
    expect(classifyFindingCategory('xmrig connects to pool.example:3333').id).toBe('cryptominers')
    expect(classifyFindingCategory('/home/u/.vscode/tasks.json folderOpen').id).toBe('ide-workspace-trojans')
  })
})
