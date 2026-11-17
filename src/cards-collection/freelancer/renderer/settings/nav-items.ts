import { useSettingsIntent } from '../../../../renderer/src/lib/settings-intent'
import type { SettingsTabKey } from './settings-types'

export interface SettingsNavItem {
  key: SettingsTabKey
  label: string
  icon: string
  danger?: boolean
}

/** The sections of the project settings, in the order they are listed. */
export const SETTINGS_NAV_ITEMS: SettingsNavItem[] = [
  { key: 'general', label: 'General', icon: 'ℹ' },
  { key: 'powers', label: 'Add Power', icon: '⚡' },
  { key: 'activity', label: 'Activity', icon: '📈' },
  { key: 'ai', label: 'AI Configuration', icon: '✨' },
  { key: 'documents', label: 'Documents & Specs', icon: '📄' },
  { key: 'sources', label: 'Sources', icon: '🔌' },
  { key: 'channels', label: 'Channels', icon: '#' },
  { key: 'schedule', label: 'Schedule', icon: '📅' },
  { key: 'dashboard', label: 'Dashboard', icon: '📊' },
  { key: 'sidebar', label: 'Sidebar layout', icon: '◫' },
  { key: 'danger', label: 'Danger zone', icon: '⚠', danger: true }
]

/** The section to open first: one asked for by a button (Add Power), otherwise the default. */
export const initialSettingsTab = (): SettingsTabKey => (useSettingsIntent.getState().consume() as SettingsTabKey | null) ?? 'ai'
