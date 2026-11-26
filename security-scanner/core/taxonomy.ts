import { TAXONOMY_PART_1 } from './taxonomy/part1'
import { TAXONOMY_PART_2 } from './taxonomy/part2'
import { TAXONOMY_PART_3 } from './taxonomy/part3'
import { TAXONOMY_PART_4 } from './taxonomy/part4'
import type { MalwareCategory } from './taxonomy/types'

export type { CategoryPlatform, CategoryScanMode, MalwareCategory } from './taxonomy/types'

export const MALWARE_TAXONOMY: readonly MalwareCategory[] = [
  ...TAXONOMY_PART_1,
  ...TAXONOMY_PART_2,
  ...TAXONOMY_PART_3,
  ...TAXONOMY_PART_4
]

const BY_ID_OR_ALIAS = new Map<string, MalwareCategory>()
for (const cat of MALWARE_TAXONOMY) {
  BY_ID_OR_ALIAS.set(cat.id, cat)
  for (const alias of cat.aliases) BY_ID_OR_ALIAS.set(alias, cat)
}

/** Resolves either a v2 category ID or one of the legacy 12-category alias IDs. */
export function resolveCategoryById(idOrAlias: string): MalwareCategory | undefined {
  return BY_ID_OR_ALIAS.get(idOrAlias)
}

export interface BenignAllowlistEntry {
  id: string
  description: string
  pathSubstrings: readonly string[]
  textPatterns: readonly RegExp[]
}

export const BENIGN_ALLOWLIST: readonly BenignAllowlistEntry[] = [
  {
    id: 'cosmic-hidden-payload-test',
    description: 'Cosmic-Browser architecture test checking for absence of hidden payload markers',
    pathSubstrings: ['Cosmic-Browser/tests/architecture/no-hidden-payload.test.ts', 'tests/architecture/no-hidden-payload.test.ts'],
    textPatterns: [/no-hidden-payload\.test\.ts/i]
  },
  {
    id: 'hermes-inline-python',
    description: 'Hermes agent bundled Python 3.14 inline runner (-I -c)',
    pathSubstrings: ['.hermes/tools/python-3.14.9+20261021-linux-x64/bin/python3'],
    textPatterns: [/\.hermes\/tools\/python-3\.14\.9\+20261021-linux-x64\/bin\/python3/i]
  }
]

export function isBenignAllowlisted(text: string, path?: string): boolean {
  const combined = path ? `${path} ${text}` : text
  return BENIGN_ALLOWLIST.some(
    (entry) =>
      entry.pathSubstrings.some((sub) => combined.includes(sub)) ||
      entry.textPatterns.some((rx) => rx.test(combined))
  )
}

export function totalThreatTypesCount(): number {
  return MALWARE_TAXONOMY.reduce((sum, cat) => sum + cat.threatTypes.length, 0)
}

export function classifyFindingCategory(text: string): MalwareCategory {
  const lower = text.toLowerCase()
  if (/\.vscode|tasks\.json|eslint|vite\.config|woff2|\.git\/hooks/.test(lower)) return resolveCategoryById('ide-workspace-trojans')!
  if (/\.pkl\b|\.pt\b|keras|safetensors|onnx/.test(lower)) return resolveCategoryById('ml-model-serialization')!
  if (/github\/workflows|pull_request_target|\bci\/cd\b/.test(lower)) return resolveCategoryById('ci-cd-pipelines')!
  if (/skill\.md|\bmcp\b|gitleaks|api[_-]?key|\.env\b/.test(lower)) return resolveCategoryById('ai-agent-threats')!
  if (/reverse shell|authorized_keys|\bc2\b|\bbeacon|\bsocks5?\b|\btor\b/.test(lower)) return resolveCategoryById('network-c2-exfil')!
  if (/cookie|keylogger|staging|clipboard|ssh\/id_/.test(lower)) return resolveCategoryById('infostealers-creds')!
  if (/memfd|deleted\)|hollowing|reflective/.test(lower)) return resolveCategoryById('fileless-memory')!
  if (/ld_preload|rootkit|rkhunter|\bpam\b|pacman -qkk/.test(lower)) return resolveCategoryById('rootkits-kernel')!
  if (/systemd|crontab|autostart|\.bashrc|\.zshrc|udev|launchagent/.test(lower)) return resolveCategoryById('persistence-autoruns')!
  if (/xmrig|\bminer\b|stratum|:(3333|4444|14444)\b/.test(lower)) return resolveCategoryById('cryptominers')!
  if (/canary|vssadmin/.test(lower)) return resolveCategoryById('ransomware-canaries')!
  if (/ransom|wiper|fork bomb|clamav/.test(lower)) return resolveCategoryById('ransomware-wipers')!
  if (/docker\.sock|privileged|container/.test(lower)) return resolveCategoryById('container-escape')!
  if (/\/etc\/hosts|firewall|proxy|tunnel|urlhaus/.test(lower)) return resolveCategoryById('network-dns-proxy')!
  if (/extension|all_urls|native messaging/.test(lower)) return resolveCategoryById('browser-extensions')!
  if (/sudoers|cap_sys_admin|polkit|unquoted/.test(lower)) return resolveCategoryById('privilege-escalation')!
  if (/uefi|secure boot|fwupd|sip|bitlocker/.test(lower)) return resolveCategoryById('firmware-boot')!
  if (/macro|\bpdf\b|\bpup\b|adware|\.lnk\b/.test(lower)) return resolveCategoryById('document-droppers-pup')!
  if (/entropy|base64|suid|sgid|corrupt|polyglot/.test(lower)) return resolveCategoryById('obfuscated-corrupt')!
  return resolveCategoryById('supply-chain-repos')!
}
