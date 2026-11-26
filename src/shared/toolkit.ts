import type { HostInfo } from './laptop-host'

/** One tool as the Toolkit page shows it for this computer. */
export interface ToolkitItem {
  id: string
  name: string
  purpose: string
  tier: 'core' | 'recommended' | 'optional'
  categories: string[]
  /** Whether the tool runs on this OS at all. */
  availableHere: boolean
  installed: boolean
  path?: string
  version?: string
  /** How to get it on this computer, or null when it does not run here. */
  install: { source: string; command: string } | null
  sendsData: false | string
  licence: string
  homepage: string
}

export interface ToolkitReport {
  host: HostInfo
  at: number
  items: ToolkitItem[]
  /** Per threat category: how many of its tools for this OS are installed. */
  coverage: Array<{ category: string; installed: number; available: number }>
}
