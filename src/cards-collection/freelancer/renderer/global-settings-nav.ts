export type SettingsTabKey =
  | 'general'
  | 'dashboard'
  | 'sidebar'
  | 'ai'
  | 'accounts'
  | 'logs'
  | 'activity'
  | 'scrape-logs'
  | 'maintenance'
  | 'advance'
  | 'card-defaults'
  | 'domain-scrapers'
  | 'base-cards'
  | 'mascot'

/** The sections of Global Settings, in the order they are listed. */
export const GLOBAL_NAV_ITEMS: Array<{ key: SettingsTabKey; label: string; icon: string }> = [
  { key: 'general', label: 'Preferences & Appearance', icon: '🎨' },
  { key: 'dashboard', label: 'Dashboard', icon: '📊' },
  { key: 'advance', label: 'Advance Control', icon: '🎛️' },
  { key: 'card-defaults', label: 'Card Defaults', icon: '🃏' },
  { key: 'base-cards', label: 'Base Reference Cards', icon: '🧬' },
  { key: 'domain-scrapers', label: 'Domain scrapers', icon: '🕸️' },
  { key: 'sidebar', label: 'Sidebar & Navigation', icon: '📑' },
  { key: 'mascot', label: 'Mascot', icon: '🪐' },
  { key: 'ai', label: 'Global AI & NVIDIA NIM', icon: '🤖' },
  { key: 'accounts', label: 'Accounts & Workspaces', icon: '👥' },
  { key: 'logs', label: 'App Logs', icon: '📜' },
  { key: 'activity', label: 'Agent Activity', icon: '📈' },
  { key: 'scrape-logs', label: 'Scrape Logs', icon: '🕷️' },
  { key: 'maintenance', label: 'System & Maintenance', icon: '🛡️' }
]
