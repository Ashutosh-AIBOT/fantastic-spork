import { execFile } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import type { CategoryScanReport, CategoryToolStatus, MalwareFinding, MalwareScanReport } from '../../src/shared/laptop'
import { buildNiceIoniceCommand, parsePolinriderOutput, resolvePolinriderScript, runWithHeavyJobMutex } from '../core/runner'
import { isBenignAllowlisted, MALWARE_TAXONOMY, resolveCategoryById } from '../core/taxonomy'
import { scanAiArtifacts, scanHighEntropyFiles, scanIdeWorkspaceFiles } from './entropy-and-fs'
import { detectToolStatus, type WhichLookup } from './tools-catalog'

const execFileAsync = promisify(execFile)

async function safeExec(bin: string, args: string[], timeout = 45_000): Promise<{ ok: boolean; stdout: string; stderr: string }> {
  const cmd = buildNiceIoniceCommand(bin, args)
  try {
    const res = await execFileAsync(cmd.bin, cmd.args, { timeout, maxBuffer: 4_000_000 })
    return { ok: true, stdout: res.stdout, stderr: res.stderr }
  } catch (e) {
    const err = e as { stdout?: string; stderr?: string; message?: string }
    return { ok: false, stdout: typeof err.stdout === 'string' ? err.stdout : '', stderr: typeof err.stderr === 'string' ? err.stderr : (err.message ?? '') }
  }
}

function countFindings(findings: readonly MalwareFinding[]): MalwareScanReport['counts'] {
  const counts = { critical: 0, high: 0, check: 0, login: 0, info: 0 }
  for (const f of findings) {
    if (f.level === 'CRITICAL') counts.critical++
    else if (f.level === 'HIGH') counts.high++
    else if (f.level === 'CHECK') counts.check++
    else if (f.level === 'LOGIN') counts.login++
    else counts.info++
  }
  return counts
}

function addMissingToolNotes(categoryId: string, categoryTitle: string, checked: CategoryToolStatus[], findings: MalwareFinding[]): void {
  const missing = checked.filter((t) => !t.installed)
  if (missing.length === 0) return
  findings.push({
    id: `${categoryId}-missing-tools`,
    level: 'INFO',
    categoryId,
    categoryTitle,
    tool: 'tool-detector',
    summary: `Optional tools not installed (${missing.length}): ${missing.map((m) => `${m.name} [${m.installHint}]`).join('; ')}`
  })
}

async function executeCategoryChecks(
  catId: string,
  catTitle: string,
  target: string,
  has: (name: string) => boolean,
  toolsRun: string[]
): Promise<MalwareFinding[]> {
  const findings: MalwareFinding[] = []

  if (catId === 'supply-chain') {
    if (has('osv-scanner')) {
      toolsRun.push('osv-scanner')
      const res = await safeExec('osv-scanner', ['--format=json', '-r', target])
      if (res.stdout.includes('"vulns":')) {
        findings.push({ id: 'osv-vuln', level: 'HIGH', categoryId: catId, categoryTitle: catTitle, tool: 'osv-scanner', path: target, summary: 'OSV-Scanner detected vulnerable dependencies in target' })
      }
    }
    if (has('scan-mac-linux.sh')) {
      toolsRun.push('scan-mac-linux.sh')
      const res = await safeExec('bash', [resolvePolinriderScript(), '--no-history', '--', target], 90_000)
      findings.push(...parsePolinriderOutput(res.stdout, 'scan-mac-linux.sh').findings)
    }
  } else if (catId === 'ide-workspace-trojans') {
    toolsRun.push('ide-inspector')
    findings.push(...scanIdeWorkspaceFiles(target))
  } else if (catId === 'ai-agent-threats') {
    toolsRun.push('ai-artifact-check')
    findings.push(...scanAiArtifacts(target))
    if (has('gitleaks')) {
      toolsRun.push('gitleaks')
      const res = await safeExec('gitleaks', ['detect', '--source', target, '--no-git', '--exit-code', '2'])
      if (!res.ok && /leaks found:\s*[1-9]/i.test(`${res.stdout}\n${res.stderr}`)) {
        findings.push({ id: 'gitleaks-ai-secret', level: 'HIGH', categoryId: catId, categoryTitle: catTitle, tool: 'gitleaks', path: target, summary: 'Gitleaks detected potential exposed API keys/secrets in AI workspace' })
      }
    }
  } else if (catId === 'network-c2-exfil' || catId === 'network-dns-proxy') {
    if (has('ss')) {
      toolsRun.push('ss')
      const res = await safeExec('ss', ['-tulnp'])
      for (const line of res.stdout.split('\n')) {
        if (/:(4444|5555|6666|31337)\b/.test(line)) {
          findings.push({ id: `ss-c2-${findings.length + 1}`, level: 'HIGH', categoryId: catId, categoryTitle: catTitle, tool: 'ss', summary: `Suspicious listener on common C2 port: ${line.trim()}` })
        }
      }
    }
    if (catId === 'network-c2-exfil' && has('ps')) {
      toolsRun.push('ps')
      const res = await safeExec('ps', ['-eo', 'pid,comm,args'])
      for (const line of res.stdout.split('\n').slice(1)) {
        if (/(\/dev\/tcp\/|\bnc\s+-e\b|\bsocat\b.*\bexec\b)/i.test(line) && !isBenignAllowlisted(line)) {
          findings.push({ id: `ps-revshell-${findings.length + 1}`, level: 'CRITICAL', categoryId: catId, categoryTitle: catTitle, tool: 'ps', summary: `Potential reverse shell process: ${line.trim().slice(0, 160)}` })
        }
      }
    }
    if (catId === 'network-dns-proxy') {
      if (existsSync('/etc/hosts')) {
        toolsRun.push('/etc/hosts')
        const hosts = readFileSync('/etc/hosts', 'utf8')
        const suspicious = hosts.split('\n').filter((l) => l.trim() && !l.trim().startsWith('#') && !/localhost|127\.0\.0\.1|::1/.test(l))
        if (suspicious.length > 0) {
          findings.push({ id: 'hosts-custom', level: 'CHECK', categoryId: catId, categoryTitle: catTitle, tool: 'hosts-check', path: '/etc/hosts', summary: `${suspicious.length} non-localhost /etc/hosts entries present` })
        }
      }
      const fwChecks: Array<[string, string[]]> = []
      if (has('firewalld')) fwChecks.push(['firewall-cmd', ['--state']])
      if (has('ufw')) fwChecks.push(['ufw', ['status']])
      if (has('nft')) fwChecks.push(['nft', ['list', 'ruleset']])
      if (fwChecks.length > 0) {
        let fwActive = false
        for (const [bin, args] of fwChecks) {
          toolsRun.push(bin)
          const fwRes = await safeExec(bin, args, 10_000)
          if (fwRes.ok && (/running|active/i.test(fwRes.stdout) || (bin === 'nft' && fwRes.stdout.includes('chain')))) {
            fwActive = true
          }
        }
        if (!fwActive) {
          findings.push({ id: 'fw-inactive', level: 'HIGH', categoryId: catId, categoryTitle: catTitle, tool: 'firewall', summary: 'No active firewall rules detected across firewalld/ufw/nft' })
        }
      }
    }
  } else if (catId === 'infostealers-creds') {
    if (has('gitleaks')) {
      toolsRun.push('gitleaks')
      const res = await safeExec('gitleaks', ['detect', '--source', target, '--no-git', '--exit-code', '2'])
      if (!res.ok && /leaks found:\s*[1-9]/i.test(`${res.stdout}\n${res.stderr}`)) {
        findings.push({ id: 'gitleaks-secret', level: 'HIGH', categoryId: catId, categoryTitle: catTitle, tool: 'gitleaks', path: target, summary: 'Gitleaks detected exposed credentials/secrets in target' })
      }
    }
  } else if (catId === 'rootkits-kernel') {
    if (existsSync('/etc/ld.so.preload')) {
      const preload = readFileSync('/etc/ld.so.preload', 'utf8').trim()
      if (preload) {
        findings.push({ id: 'ld-preload', level: 'CRITICAL', categoryId: catId, categoryTitle: catTitle, tool: 'ld.so.preload', path: '/etc/ld.so.preload', summary: `Non-empty /etc/ld.so.preload detected: ${preload.slice(0, 120)}` })
      }
    }
    if (has('pacman -Qkk')) {
      toolsRun.push('pacman -Qkk')
      const res = await safeExec('pacman', ['-Qkk'], 45_000)
      const altered = `${res.stdout}\n${res.stderr}`
        .split('\n')
        .filter((l) => /warning:.*(SHA256|MD5|Size|Symlink|No such file)/i.test(l) && !/\.cache|\/var\/log/.test(l))
      if (altered.length > 0) {
        findings.push({ id: 'pacman-qkk', level: 'CHECK', categoryId: catId, categoryTitle: catTitle, tool: 'pacman -Qkk', summary: `${altered.length} Arch package binary/checksum integrity warning(s)` })
      }
    }
  } else if (catId === 'persistence-autoruns') {
    if (has('systemctl')) {
      toolsRun.push('systemctl')
      const res = await safeExec('systemctl', ['--user', 'list-unit-files', '--state=enabled', '--no-pager'])
      for (const line of res.stdout.split('\n')) {
        if (/\.service\s+enabled/.test(line) && !isBenignAllowlisted(line) && /\/tmp\/|\/dev\/shm\//.test(line)) {
          findings.push({ id: `systemd-${findings.length + 1}`, level: 'HIGH', categoryId: catId, categoryTitle: catTitle, tool: 'systemctl', summary: line.trim() })
        }
      }
    }
    if (has('crontab')) {
      toolsRun.push('crontab')
      const cronRes = await safeExec('crontab', ['-l'], 10_000)
      const cronLines = cronRes.stdout.split('\n').filter((l) => l.trim() && !l.trim().startsWith('#'))
      if (cronLines.length > 0 && cronLines.some((l) => /curl|wget|\/tmp\/|bash\s+-c/i.test(l))) {
        findings.push({ id: 'crontab-suspicious', level: 'HIGH', categoryId: catId, categoryTitle: catTitle, tool: 'crontab', summary: 'Suspicious command in user crontab' })
      }
    }
    if (has('lynis')) {
      toolsRun.push('lynis')
      const lynisRes = await safeExec('lynis', ['audit', 'system', '--quick', '--no-colors', '--quiet'], 45_000)
      const warns = `${lynisRes.stdout}\n${lynisRes.stderr}`.split('\n').filter((l) => /\bWarning\b/i.test(l))
      if (warns.length > 0) {
        findings.push({ id: 'lynis-warnings', level: 'CHECK', categoryId: catId, categoryTitle: catTitle, tool: 'lynis', summary: `Lynis reported ${warns.length} system warning(s)` })
      }
    }
  } else if (catId === 'cryptominers') {
    if (has('ps')) {
      toolsRun.push('ps')
      const res = await safeExec('ps', ['-eo', 'pid,pcpu,comm,args', '--sort=-pcpu'])
      for (const line of res.stdout.split('\n').slice(1, 25)) {
        if (/(xmrig|minerd|cpuminer|stratum\+tcp)/i.test(line) && !isBenignAllowlisted(line)) {
          findings.push({ id: `miner-proc-${findings.length + 1}`, level: 'CRITICAL', categoryId: catId, categoryTitle: catTitle, tool: 'ps', summary: `Suspicious miner process: ${line.trim().slice(0, 180)}` })
        }
      }
    }
    if (has('ss')) {
      toolsRun.push('ss')
      const res = await safeExec('ss', ['-tnp'])
      for (const line of res.stdout.split('\n')) {
        if (/:(3333|4444|14444)\b/.test(line)) {
          findings.push({ id: `stratum-port-${findings.length + 1}`, level: 'HIGH', categoryId: catId, categoryTitle: catTitle, tool: 'ss', summary: `Stratum mining port connection: ${line.trim()}` })
        }
      }
    }
  } else if (catId === 'ransomware-wipers') {
    toolsRun.push('entropy-scanner')
    findings.push(...scanHighEntropyFiles(target))
  } else if (catId === 'container-escape') {
    if (has('docker ps')) {
      toolsRun.push('docker ps')
      const res = await safeExec('docker', ['ps', '-q'])
      const ids = res.stdout.trim().split('\n').filter(Boolean)
      if (ids.length > 0) {
        const insp = await safeExec('docker', ['inspect', '--format', '{{.Name}} priv={{.HostConfig.Privileged}} net={{.HostConfig.NetworkMode}} pid={{.HostConfig.PidMode}} mounts={{range .Mounts}}{{.Source}};{{end}}', ...ids.slice(0, 30)])
        for (const line of insp.stdout.split('\n')) {
          if (/priv=true|net=host|pid=host|docker\.sock/.test(line)) {
            findings.push({ id: `docker-priv-${findings.length + 1}`, level: 'HIGH', categoryId: catId, categoryTitle: catTitle, tool: 'docker ps', summary: `High-privilege container posture: ${line.trim().slice(0, 160)}` })
          }
        }
        findings.push({ id: 'docker-ps-count', level: 'INFO', categoryId: catId, categoryTitle: catTitle, tool: 'docker ps', summary: `${ids.length} running Docker container(s) inspected` })
      }
    }
  } else if (catId === 'obfuscated-corrupt') {
    toolsRun.push('entropy-scanner')
    findings.push(...scanHighEntropyFiles(target))
    if (has('file')) {
      toolsRun.push('file')
      const res = await safeExec('file', ['-b', target], 5_000)
      if (/ELF.*statically linked/i.test(res.stdout)) {
        findings.push({ id: 'file-static-elf', level: 'CHECK', categoryId: catId, categoryTitle: catTitle, tool: 'file', path: target, summary: `Statically linked ELF binary detected: ${res.stdout.trim()}` })
      }
    }
  }

  return findings
}

export async function runCategoryScan(
  req: { categoryId: string; targetPath?: string },
  whichFn?: WhichLookup
): Promise<CategoryScanReport> {
  const cat = resolveCategoryById(req.categoryId)
  if (!cat) {
    throw new Error(`Unknown malware category: ${req.categoryId}`)
  }
  return runWithHeavyJobMutex(async () => {
    const started = Date.now()
    const target = req.targetPath?.trim() || join(homedir(), 'Downloads')
    const toolsChecked = await Promise.all(cat.tools.map((t) => detectToolStatus(t, whichFn)))
    const installedSet = new Set(toolsChecked.filter((t) => t.installed).map((t) => t.name))
    const toolsRun: string[] = []

    const findings = await executeCategoryChecks(cat.id, cat.title, target, (n) => installedSet.has(n), toolsRun)
    addMissingToolNotes(cat.id, cat.title, toolsChecked, findings)

    return {
      at: started,
      categoryId: cat.id,
      categoryTitle: cat.title,
      durationMs: Date.now() - started,
      toolsChecked,
      toolsRun,
      findings,
      counts: countFindings(findings)
    }
  })
}
