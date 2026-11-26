import type { MalwareCategory } from './types'

export const TAXONOMY_PART_2: readonly MalwareCategory[] = [
  {
    id: 'network-c2-exfil',
    num: 6,
    title: 'Backdoors, Reverse Shells & C2 Implants',
    description: 'Interactive shells, outbound C2 beacons, and covert SOCKS/Tor tunnels.',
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
    platforms: ['linux', 'darwin', 'win32'],
    tools: ['yara', 'clamav', 'lynis'],
    modes: ['targeted', 'full'],
    agentEscalationTool: 'inspect_network_socket',
    aliases: ['backdoors-c2']
  },
  {
    id: 'infostealers-creds',
    num: 7,
    title: 'InfoStealers & Credential Harvesters',
    description: 'Cookie/token stealers, SSH/GPG key harvesters, and clipboard/keystroke spies.',
    threatLevel: 'Critical',
    threatTypes: [
      'browser cookie/session stealers',
      'SSH/GPG key harvesters',
      'cloud/GitHub token stealers',
      'clipboard hijackers',
      'X11/Wayland/evdev keyloggers',
      '/tmp and ~/.npm staging archives'
    ],
    platforms: ['linux', 'darwin', 'win32'],
    tools: ['scan-mac-linux.sh', 'gitleaks', 'yara'],
    modes: ['mini', 'targeted', 'full'],
    agentEscalationTool: 'run_secret_audit',
    aliases: ['infostealers']
  },
  {
    id: 'rootkits-kernel',
    num: 8,
    title: 'Rootkits & Kernel/Binary Tampering',
    description: 'LD_PRELOAD hooks, kernel modules, trojanized system binaries, and PAM backdoors.',
    threatLevel: 'Critical',
    threatTypes: [
      'LD_PRELOAD userland rootkits',
      'LKM/eBPF rootkits',
      'trojanized /bin/* binaries',
      'trojanized sshd',
      'hidden processes/ports',
      'PAM backdoors'
    ],
    platforms: ['linux', 'darwin', 'win32'],
    tools: ['rkhunter', 'chkrootkit', 'pacman -Qkk'],
    modes: ['targeted', 'full'],
    agentEscalationTool: 'inspect_kernel_and_preload',
    aliases: ['rootkits']
  },
  {
    id: 'persistence-autoruns',
    num: 9,
    title: 'Persistence & Auto-Start',
    description: 'Unauthorized systemd units, cron jobs, LaunchAgents, Run keys, and shell rc hooks.',
    threatLevel: 'High',
    threatTypes: [
      'malicious systemd user/system units',
      'cron/at jobs',
      'XDG .desktop autostart',
      '.bashrc/.zshrc injections',
      'udev rules',
      'LaunchAgents/Scheduled Tasks'
    ],
    platforms: ['linux', 'darwin', 'win32'],
    tools: ['lynis', 'rkhunter', 'chkrootkit'],
    modes: ['mini', 'targeted', 'full'],
    agentEscalationTool: 'inspect_persistence_unit',
    aliases: ['persistence']
  },
  {
    id: 'cryptominers',
    num: 10,
    title: 'Cryptominers & Resource Hijackers',
    description: 'CPU/GPU miners, Stratum pool connections, and masquerading worker processes.',
    threatLevel: 'High',
    threatTypes: [
      'XMRig CPU miners',
      'GPU miners',
      'hidden container miners',
      'Stratum ports (3333/4444/14444)',
      'Wasm miners',
      '[kworker] masquerading'
    ],
    platforms: ['linux', 'darwin', 'win32'],
    tools: ['yara', 'clamav', 'lynis'],
    modes: ['targeted', 'full'],
    agentEscalationTool: 'inspect_high_resource_proc',
    aliases: []
  }
]
