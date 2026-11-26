/**
 * The laptop sections of the Profile Home card, grouped by kind of job. Only Profile Home shows them.
 * `embed: true` rows open a web tab (the System health page); the rest are card pages.
 * Keys are kept from before the regroup so saved navigation still lands on the same page.
 */
export interface ComputerRow { id: string; title: string; icon: string; key: string; embed?: boolean }
export interface ComputerGroup { slug: string; label: string; items: readonly ComputerRow[] }

export const COMPUTER_GROUPS: readonly ComputerGroup[] = [
  {
    slug: 'my-computer',
    label: '🖥️ My Computer',
    items: [
      { id: 'computer-overview', title: 'Overview', icon: '📊', key: 'c:page:computer-overview' },
      { id: 'system-health', title: 'System health', icon: '🩺', key: 'c:preset:system-health', embed: true },
      { id: 'computer-storage', title: 'Space & Disk', icon: '💾', key: 'smart:computer-storage' },
      { id: 'computer-toolkit', title: 'Toolkit', icon: '🧰', key: 'c:page:computer-toolkit' }
    ]
  },
  {
    slug: 'security-center',
    label: '🛡️ Security Center',
    items: [
      { id: 'malware-scanner', title: 'Scan Center', icon: '🛡️', key: 'c:page:malware-scanner' },
      { id: 'computer-security', title: 'Hardening & Repos', icon: '🔐', key: 'smart:computer-security' },
      { id: 'docker-sandbox', title: 'Sandbox Lab', icon: '🐳', key: 'c:page:docker-sandbox' }
    ]
  },
  {
    slug: 'cleanup-and-sync',
    label: '🧹 Cleanup & Sync',
    items: [
      { id: 'backup-cleanup', title: 'Cleanup Advisor', icon: '🧹', key: 'c:page:backup-cleanup' },
      { id: 'workshop-sync', title: 'Workshop Sync', icon: '🔄', key: 'c:page:workshop-sync' },
      { id: 'protected-items', title: 'Protected Items', icon: '🔒', key: 'c:page:protected-items' },
      { id: 'data-vault', title: 'Vault', icon: '🔐', key: 'c:page:data-vault' }
    ]
  },
  {
    slug: 'command-center',
    label: '🤖 Command Center',
    items: [
      { id: 'agent-approvals', title: 'Approvals', icon: '✅', key: 'c:page:agent-approvals' },
      { id: 'agent-access', title: 'Agent Access', icon: '🔌', key: 'c:page:agent-access' },
      { id: 'card-activity', title: 'Card Activity', icon: '🧾', key: 'c:page:card-activity' }
    ]
  }
]
