import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import type { CategoryCatalogItem, CategoryToolStatus } from '../../src/shared/laptop'
import { resolvePolinriderScript } from '../core/runner'
import { MALWARE_TAXONOMY } from '../core/taxonomy'
import { thisHost } from '../platform/detect'
import { installFor, toolById } from '../tools/registry'
import type { HostInfo } from '../../src/shared/laptop-host'

const execFileAsync = promisify(execFile)

interface ToolSpec {
  bin: string | null
  required: boolean
  installHint: string
}

const VENV_PIP = '~/.cosmic-security/venv/bin/pip install'

export const TOOL_SPECS: Record<string, ToolSpec> = {
  'scan-mac-linux.sh': { bin: null, required: true, installHint: 'Bundled PolinRider script' },
  'osv-scanner': { bin: 'osv-scanner', required: true, installHint: 'sudo pacman -S osv-scanner' },
  gitleaks: { bin: 'gitleaks', required: true, installHint: 'sudo pacman -S gitleaks' },
  lynis: { bin: 'lynis', required: true, installHint: 'sudo pacman -S lynis' },
  'pacman -Qkk': { bin: 'pacman', required: true, installHint: 'Built-in Arch Linux pacman' },
  ss: { bin: 'ss', required: true, installHint: 'sudo pacman -S iproute2' },
  ps: { bin: 'ps', required: true, installHint: 'sudo pacman -S procps-ng' },
  'docker ps': { bin: 'docker', required: true, installHint: 'sudo pacman -S docker' },
  file: { bin: 'file', required: true, installHint: 'sudo pacman -S file' },
  'entropy-scanner': { bin: null, required: true, installHint: 'Built-in Node Shannon entropy scanner' },
  systemctl: { bin: 'systemctl', required: true, installHint: 'Built-in systemd' },
  crontab: { bin: 'crontab', required: false, installHint: 'sudo pacman -S cronie' },
  'nvidia-smi': { bin: 'nvidia-smi', required: false, installHint: 'NVIDIA driver package' },
  firewalld: { bin: 'firewall-cmd', required: false, installHint: 'sudo pacman -S firewalld' },
  nft: { bin: 'nft', required: false, installHint: 'sudo pacman -S nftables' },
  ufw: { bin: 'ufw', required: false, installHint: 'sudo pacman -S ufw' },
  'threatfox-ioc': { bin: null, required: false, installHint: 'Click Update IOC Feeds in UI' },
  urlhaus: { bin: null, required: false, installHint: 'Click Update IOC Feeds in UI' },
  yara: { bin: 'yara', required: false, installHint: 'sudo pacman -S yara' },
  'yara-forge': { bin: 'yara', required: false, installHint: 'sudo pacman -S yara && fetch YARAHQ/yara-forge' },
  'signature-base': { bin: 'yara', required: false, installHint: 'sudo pacman -S yara && clone Neo23x0/signature-base' },
  'reversinglabs-yara-rules': { bin: 'yara', required: false, installHint: 'sudo pacman -S yara && clone ReversingLabs/reversinglabs-yara-rules' },
  rkhunter: { bin: 'rkhunter', required: false, installHint: 'sudo pacman -S rkhunter' },
  clamav: { bin: 'clamscan', required: false, installHint: 'sudo pacman -S clamav && sudo freshclam' },
  trivy: { bin: 'trivy', required: false, installHint: 'sudo pacman -S trivy' },
  semgrep: { bin: 'semgrep', required: false, installHint: `${VENV_PIP} semgrep` },
  guarddog: { bin: 'guarddog', required: false, installHint: `${VENV_PIP} guarddog` },
  modelscan: { bin: 'modelscan', required: false, installHint: `${VENV_PIP} modelscan` },
  picklescan: { bin: 'picklescan', required: false, installHint: `${VENV_PIP} picklescan` },
  fickling: { bin: 'fickling', required: false, installHint: `${VENV_PIP} fickling` },
  'SecureAI-Scan': { bin: 'secureai-scan', required: false, installHint: 'git clone akanthed/SecureAI-Scan' },
  'skillscan-security': { bin: 'skillscan', required: false, installHint: `${VENV_PIP} skillscan-security` },
  'mcp-scan-action': { bin: 'mcp-scan', required: false, installHint: `${VENV_PIP} mcp-scan` },
  trufflehog: { bin: 'trufflehog', required: false, installHint: 'yay -S trufflehog-bin' },
  osquery: { bin: 'osqueryi', required: false, installHint: 'yay -S osquery' }
}

export type WhichLookup = (bin: string) => Promise<string | null>

export async function defaultWhichLookup(bin: string): Promise<string | null> {
  const localCandidates = [
    join(homedir(), '.cosmic-security', 'venv', 'bin', bin),
    join(homedir(), '.local', 'bin', bin)
  ]
  for (const c of localCandidates) {
    if (existsSync(c)) return c
  }
  try {
    const res = await execFileAsync('which', [bin], { timeout: 3000 })
    const out = res.stdout.trim().split('\n')[0]?.trim()
    return out || null
  } catch {
    return null
  }
}

/** The install hint for this computer from the tool registry (falls back to the Arch hint when the tool is not in it). */
function hintFor(toolName: string, fallback: string, host?: HostInfo): string {
  const def = toolById(toolName)
  if (!def || !host) return fallback
  return installFor(def, host)?.command ?? `Not available on ${host.name}`
}

export async function detectToolStatus(
  toolName: string,
  whichFn: WhichLookup = defaultWhichLookup,
  host?: HostInfo
): Promise<CategoryToolStatus> {
  const base = TOOL_SPECS[toolName] ?? {
    bin: toolName.split(' ')[0]!,
    required: false,
    installHint: `Install ${toolName}`
  }
  const spec = { ...base, installHint: hintFor(toolName, base.installHint, host) }

  if (toolName === 'scan-mac-linux.sh') {
    const p = resolvePolinriderScript()
    return { name: toolName, installed: existsSync(p), required: spec.required, installHint: spec.installHint, path: p }
  }
  if (spec.bin === null) {
    return { name: toolName, installed: true, required: spec.required, installHint: spec.installHint }
  }

  const found = await whichFn(spec.bin)
  return {
    name: toolName,
    installed: Boolean(found),
    required: spec.required,
    installHint: spec.installHint,
    path: found ?? undefined
  }
}

export async function getTaxonomyWithToolStatus(
  whichFn: WhichLookup = defaultWhichLookup,
  host?: HostInfo
): Promise<CategoryCatalogItem[]> {
  const where = host ?? (await thisHost())
  const uniqueTools = new Set<string>()
  for (const cat of MALWARE_TAXONOMY) {
    for (const t of cat.tools) uniqueTools.add(t)
  }

  const statusEntries = await Promise.all(
    [...uniqueTools].map(async (t) => [t, await detectToolStatus(t, whichFn, where)] as const)
  )
  const statusMap = new Map<string, CategoryToolStatus>(statusEntries)

  return MALWARE_TAXONOMY.map((cat) => ({
    id: cat.id,
    num: cat.num,
    title: cat.title,
    threatLevel: cat.threatLevel,
    threatTypes: cat.threatTypes,
    tools: cat.tools.map((t) => statusMap.get(t)!),
    agentEscalationTool: cat.agentEscalationTool
  }))
}
