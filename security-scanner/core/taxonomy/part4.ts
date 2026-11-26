import type { MalwareCategory } from './types'

export const TAXONOMY_PART_4: readonly MalwareCategory[] = [
  {
    id: 'fileless-memory',
    num: 16,
    title: 'Fileless & In-Memory Execution',
    description: 'Processes running from deleted executables, memfd_create payloads, and process hollowing.',
    threatLevel: 'Critical',
    threatTypes: [
      '/proc/<pid>/exe (deleted) execution',
      'memfd_create anonymous ELF',
      'LD_AUDIT / ptrace injection',
      'process hollowing / reflective DLL',
      'in-memory PowerShell/OSAScript'
    ],
    platforms: ['linux', 'darwin', 'win32'],
    tools: ['yara', 'rkhunter', 'defender'],
    modes: ['targeted', 'full'],
    agentEscalationTool: 'inspect_kernel_and_preload',
    aliases: []
  },
  {
    id: 'browser-extensions',
    num: 17,
    title: 'Browser Extensions & Session Hijackers',
    description: 'Malicious unpacked extensions, broad host permissions, and OAuth token stealers.',
    threatLevel: 'High',
    threatTypes: [
      'malicious unpacked Chrome extension',
      'broad <all_urls> data exfil',
      'OAuth/session cookie hijack',
      'injected search redirector',
      'rogue native messaging host'
    ],
    platforms: ['linux', 'darwin', 'win32'],
    tools: ['yara', 'gitleaks', 'clamav'],
    modes: ['mini', 'targeted', 'full'],
    agentEscalationTool: 'inspect_browser_extensions',
    aliases: []
  },
  {
    id: 'privilege-escalation',
    num: 18,
    title: 'Local Privilege Escalation Surface',
    description: 'Dangerous sudoers rules, writable SUID paths, capabilities abuse, and weak service ACLs.',
    threatLevel: 'High',
    threatTypes: [
      'NOPASSWD sudoers wildcards',
      'writable PATH in root cron/service',
      'unexpected Linux capabilities (cap_sys_admin)',
      'unquoted Windows service paths',
      'weak polkit/dtrace permissions'
    ],
    platforms: ['linux', 'darwin', 'win32'],
    tools: ['lynis', 'chkrootkit', 'rkhunter'],
    modes: ['targeted', 'full'],
    agentEscalationTool: 'inspect_privesc_surface',
    aliases: []
  },
  {
    id: 'firmware-boot',
    num: 19,
    title: 'Firmware, UEFI & Boot Posture',
    description: 'Secure Boot state, TPM/BitLocker/FileVault posture, and outdated firmware CVEs.',
    threatLevel: 'High',
    threatTypes: [
      'Secure Boot disabled',
      'known UEFI/firmware CVE',
      'kernel taint or lockdown disabled',
      'VBS/HVCI or SIP disabled',
      'unsigned out-of-tree kernel driver'
    ],
    platforms: ['linux', 'darwin', 'win32'],
    tools: ['fwupdmgr', 'lynis'],
    modes: ['full'],
    agentEscalationTool: 'inspect_firmware_posture',
    aliases: []
  },
  {
    id: 'document-droppers-pup',
    num: 20,
    title: 'Document Droppers, Macros & PUP',
    description: 'Weaponized Office/PDF droppers, fake installers, adware, and unwanted bundlers.',
    threatLevel: 'Medium-High',
    threatTypes: [
      'malicious Office VBA macro',
      'PDF embedded JS/launch action',
      'fake dmg/msi/AppImage installer',
      'bundled adware / PUP',
      'LNK/shortcut command dropper'
    ],
    platforms: ['linux', 'darwin', 'win32'],
    tools: ['clamav', 'yara', 'defender'],
    modes: ['mini', 'targeted', 'full'],
    agentEscalationTool: 'inspect_document_dropper',
    aliases: []
  }
]
