export interface MalwareCategory {
  id: string
  num: number
  title: string
  threatLevel: 'Critical' | 'High' | 'Medium-High'
  threatTypes: readonly string[]
  tools: readonly string[]
  agentEscalationTool: string
}

export const MALWARE_TAXONOMY: readonly MalwareCategory[] = [
  {
    id: 'supply-chain',
    num: 1,
    title: 'Supply-Chain & Package-Manager',
    threatLevel: 'Critical',
    threatTypes: [
      'PolinRider',
      'npm preinstall/postinstall worms',
      'PyPI setup.py trojans',
      'typosquatting',
      'dependency confusion',
      'compromised lockfiles',
      'GitHub Action tag hijacking'
    ],
    tools: ['scan-mac-linux.sh', 'guarddog', 'osv-scanner', 'semgrep', 'trivy'],
    agentEscalationTool: 'inspect_repo_supply_chain'
  },
  {
    id: 'ide-workspace',
    num: 2,
    title: 'IDE, Workspace & Dev-Tool Trojans',
    threatLevel: 'Critical',
    threatTypes: [
      '.vscode/tasks.json folderOpen',
      'poisoned eslint config',
      'poisoned vite/esbuild/tailwind config',
      '200+ whitespace-padded payloads',
      'fake font droppers (fa-solid-*.woff2)',
      '.git/hooks backdoors'
    ],
    tools: ['scan-mac-linux.sh', 'semgrep', 'yara-forge'],
    agentEscalationTool: 'inspect_ide_workspace'
  },
  {
    id: 'ai-llm-mcp',
    num: 3,
    title: 'AI / LLM / MCP / Agent-Skill Threats',
    threatLevel: 'Critical',
    threatTypes: [
      'malicious .pkl/.pt/.bin deserialization',
      'poisoned SKILL.md prompt injection',
      'malicious MCP tool handlers',
      'RAG exfiltration',
      '.env/API-key harvesters',
      'rogue agent skill scripts'
    ],
    tools: ['modelscan', 'picklescan', 'fickling', 'SecureAI-Scan', 'skillscan-security', 'mcp-scan-action', 'gitleaks'],
    agentEscalationTool: 'inspect_agent_and_mcp_config'
  },
  {
    id: 'backdoors-c2',
    num: 4,
    title: 'Backdoors, Reverse Shells & C2 Implants',
    threatLevel: 'Critical',
    threatTypes: [
      'bash reverse shells',
      'python/node reverse shells',
      'authorized_keys injection',
      'webshells',
      'bind shells',
      'C2 beacons',
      'covert SOCKS/Tor proxies'
    ],
    tools: ['ss', 'ps', 'signature-base', 'threatfox-ioc', 'osquery'],
    agentEscalationTool: 'inspect_network_socket'
  },
  {
    id: 'infostealers',
    num: 5,
    title: 'InfoStealers & Credential Harvesters',
    threatLevel: 'Critical',
    threatTypes: [
      'browser cookie/session stealers',
      'SSH/GPG key harvesters',
      'cloud/GitHub token stealers',
      'clipboard hijackers',
      'X11/Wayland/evdev keyloggers',
      '/tmp and ~/.npm staging archives'
    ],
    tools: ['scan-mac-linux.sh', 'gitleaks', 'trufflehog', 'yara', 'osquery'],
    agentEscalationTool: 'run_secret_audit'
  },
  {
    id: 'rootkits',
    num: 6,
    title: 'Rootkits & Kernel/Binary Tampering',
    threatLevel: 'Critical',
    threatTypes: [
      'LD_PRELOAD userland rootkits',
      'LKM/eBPF rootkits',
      'trojanized /bin/* binaries',
      'trojanized sshd',
      'hidden processes/ports',
      'PAM backdoors'
    ],
    tools: ['rkhunter', 'pacman -Qkk', 'osquery'],
    agentEscalationTool: 'inspect_kernel_and_preload'
  },
  {
    id: 'persistence',
    num: 7,
    title: 'Persistence & Auto-Start',
    threatLevel: 'High',
    threatTypes: [
      'malicious systemd user/system units',
      'cron/at jobs',
      'XDG .desktop autostart',
      '.bashrc/.zshrc injections',
      'udev rules'
    ],
    tools: ['systemctl', 'crontab', 'lynis', 'osquery'],
    agentEscalationTool: 'inspect_persistence_unit'
  },
  {
    id: 'cryptominers',
    num: 8,
    title: 'Cryptominers & Resource Hijackers',
    threatLevel: 'High',
    threatTypes: [
      'XMRig CPU miners',
      'GPU miners',
      'hidden container miners',
      'Stratum ports (3333/4444/14444)',
      'Wasm miners',
      '[kworker] masquerading'
    ],
    tools: ['ps', 'nvidia-smi', 'ss', 'yara'],
    agentEscalationTool: 'inspect_high_resource_proc'
  },
  {
    id: 'ransomware-wipers',
    num: 9,
    title: 'Ransomware, Wipers & Sabotage',
    threatLevel: 'Critical',
    threatTypes: [
      'mass encryption scripts',
      'backup/shadow deletion',
      'disk wipers',
      'fork bombs',
      'destructive rm -rf payloads'
    ],
    tools: ['signature-base', 'semgrep', 'clamav'],
    agentEscalationTool: 'run_yara_or_clam_target'
  },
  {
    id: 'container-escape',
    num: 10,
    title: 'Container & Docker Escape/Poisoning',
    threatLevel: 'High',
    threatTypes: [
      'privileged containers',
      'host-pid containers',
      'docker.sock abuse',
      'curl|bash Dockerfiles',
      'trojanized base images'
    ],
    tools: ['trivy', 'docker ps'],
    agentEscalationTool: 'inspect_container_posture'
  },
  {
    id: 'network-dns',
    num: 11,
    title: 'Network & DNS Hijacking',
    threatLevel: 'High',
    threatTypes: [
      '/etc/hosts poisoning',
      'rogue proxy env vars',
      'MITM tools',
      'unauthorized SSH tunnels',
      'disabled firewall'
    ],
    tools: ['firewalld', 'nft', 'ufw', 'ss', 'urlhaus'],
    agentEscalationTool: 'inspect_network_socket'
  },
  {
    id: 'obfuscated-corrupt',
    num: 12,
    title: 'Obfuscated, Packed & Corrupt Files',
    threatLevel: 'Medium-High',
    threatTypes: [
      'high-entropy ELF packers',
      'Base64/Hex/Eval JS/Python',
      'zero-byte/corrupt binaries',
      'polyglot font/image files',
      'SUID/SGID anomalies'
    ],
    tools: ['file', 'entropy-scanner', 'pacman -Qkk', 'reversinglabs-yara-rules'],
    agentEscalationTool: 'inspect_obfuscated_file'
  }
]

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
  if (/\.vscode|tasks\.json|eslint|vite\.config|woff2|\.git\/hooks/.test(lower)) return MALWARE_TAXONOMY[1]!
  if (/\.pkl\b|\.pt\b|skill\.md|\bmcp\b|gitleaks|api[_-]?key|\.env\b/.test(lower)) return MALWARE_TAXONOMY[2]!
  if (/reverse shell|authorized_keys|\bc2\b|\bbeacon|\bsocks5?\b|\btor\b/.test(lower)) return MALWARE_TAXONOMY[3]!
  if (/cookie|keylogger|staging|clipboard|ssh\/id_/.test(lower)) return MALWARE_TAXONOMY[4]!
  if (/ld_preload|rootkit|rkhunter|\bpam\b|pacman -qkk/.test(lower)) return MALWARE_TAXONOMY[5]!
  if (/systemd|crontab|autostart|\.bashrc|\.zshrc|udev/.test(lower)) return MALWARE_TAXONOMY[6]!
  if (/xmrig|\bminer\b|stratum|:(3333|4444|14444)\b/.test(lower)) return MALWARE_TAXONOMY[7]!
  if (/ransom|wiper|fork bomb|clamav/.test(lower)) return MALWARE_TAXONOMY[8]!
  if (/docker\.sock|privileged|container/.test(lower)) return MALWARE_TAXONOMY[9]!
  if (/\/etc\/hosts|firewall|proxy|tunnel|urlhaus/.test(lower)) return MALWARE_TAXONOMY[10]!
  if (/entropy|base64|suid|sgid|corrupt|polyglot/.test(lower)) return MALWARE_TAXONOMY[11]!
  return MALWARE_TAXONOMY[0]!
}
