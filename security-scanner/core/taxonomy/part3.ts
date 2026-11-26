import type { MalwareCategory } from './types'

export const TAXONOMY_PART_3: readonly MalwareCategory[] = [
  {
    id: 'ransomware-wipers',
    num: 11,
    title: 'Ransomware, Wipers & Sabotage',
    description: 'Mass file encryption payloads, shadow-copy deleters, wipers, and fork bombs.',
    threatLevel: 'Critical',
    threatTypes: [
      'mass encryption scripts',
      'backup/shadow deletion',
      'disk wipers',
      'fork bombs',
      'destructive rm -rf payloads'
    ],
    platforms: ['linux', 'darwin', 'win32'],
    tools: ['clamav', 'yara', 'defender'],
    modes: ['mini', 'targeted', 'full'],
    agentEscalationTool: 'run_yara_or_clam_target',
    aliases: []
  },
  {
    id: 'ransomware-canaries',
    num: 12,
    title: 'Ransomware Canary & Rapid-Write Traps',
    description: 'Honeypot canary files and mass-rename detection for active encryption processes.',
    threatLevel: 'Critical',
    threatTypes: [
      'canary file modification',
      'mass extension rename burst',
      'high-entropy write spike',
      'vssadmin/snapper deletion attempt',
      'boot record tamper'
    ],
    platforms: ['linux', 'darwin', 'win32'],
    tools: ['clamav', 'yara', 'defender'],
    modes: ['mini', 'targeted', 'full'],
    agentEscalationTool: 'inspect_ransomware_canaries',
    aliases: []
  },
  {
    id: 'container-escape',
    num: 13,
    title: 'Container & Docker Escape/Poisoning',
    description: 'Privileged containers, docker.sock mounts, and poisoned base images.',
    threatLevel: 'High',
    threatTypes: [
      'privileged containers',
      'host-pid containers',
      'docker.sock abuse',
      'curl|bash Dockerfiles',
      'trojanized base images'
    ],
    platforms: ['linux', 'darwin', 'win32'],
    tools: ['trivy', 'lynis'],
    modes: ['targeted', 'full'],
    agentEscalationTool: 'inspect_container_posture',
    aliases: []
  },
  {
    id: 'network-dns-proxy',
    num: 14,
    title: 'Network, DNS & Proxy Hijacking',
    description: 'Hosts poisoning, rogue proxy env vars, unauthorized root CAs, and disabled firewalls.',
    threatLevel: 'High',
    threatTypes: [
      '/etc/hosts poisoning',
      'rogue proxy env vars',
      'MITM tools & rogue root CAs',
      'unauthorized SSH tunnels',
      'disabled firewall'
    ],
    platforms: ['linux', 'darwin', 'win32'],
    tools: ['lynis', 'rkhunter'],
    modes: ['mini', 'targeted', 'full'],
    agentEscalationTool: 'inspect_dns_and_proxy',
    aliases: ['network-dns']
  },
  {
    id: 'obfuscated-corrupt',
    num: 15,
    title: 'Obfuscated, Packed & Corrupt Files',
    description: 'High-entropy packers, Base64/Eval chains, polyglot assets, and SUID anomalies.',
    threatLevel: 'Medium-High',
    threatTypes: [
      'high-entropy ELF/PE/Mach-O packers',
      'Base64/Hex/Eval JS/Python',
      'zero-byte/corrupt binaries',
      'polyglot font/image files',
      'SUID/SGID anomalies'
    ],
    platforms: ['linux', 'darwin', 'win32'],
    tools: ['yara', 'pacman -Qkk', 'clamav'],
    modes: ['targeted', 'full'],
    agentEscalationTool: 'inspect_obfuscated_file',
    aliases: []
  }
]
