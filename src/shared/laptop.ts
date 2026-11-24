/** What the app can tell about this laptop (read only, nothing leaves it) and about the AI agents installed on it. */
export interface HealthDisk { mount: string; used: number; size: number; pct: number }
export interface HealthProc { pid: number; name: string; cpu: number; mem: number }
export interface HealthTemp { label: string; c: number }
export interface HealthUnit { unit: string; scope: 'system' | 'user' }
export interface HealthContainer { name: string; image: string; status: string }
export interface HealthPort { port: number; process: string }
export interface HealthSnapshot {
  at: number
  host: string
  uptimeSec: number
  cores: number
  load: [number, number, number]
  cpuPct: number | null
  memTotal: number; memUsed: number; swapTotal: number; swapUsed: number
  disks: HealthDisk[]
  temps: HealthTemp[]
  battery: { pct: number; status: string } | null
  gpu: { name: string; util: number; memUsed: number; memTotal: number; temp: number } | null
  top: HealthProc[]
  ports: HealthPort[]
  failed: HealthUnit[]
  containers: HealthContainer[]
  /** Linux tools found on this laptop (name -> where). */
  tools: Array<{ name: string; found: boolean; use: string }>
  /** Plain-language findings, worst first; empty when all is well. */
  notes: Array<{ level: 'bad' | 'warn' | 'ok'; text: string }>
}
export interface DetectedAgent {
  id: string; name: string; about: string
  installed: boolean; running: boolean
  /** Where its own page is, when it has one and it is up. */
  url: string | null
  /** The one fixed command that starts it (null: cannot be started from here). */
  startable: boolean
  version: string
}

/** What the Smart AI card's Dashboard shows: one live reading and the agents found. */
export interface LaptopStatus { health: HealthSnapshot; agents: DetectedAgent[] }

/** State of the A2A bridge connecting Xomni & the Profile Card with Hermes and OpenClaw. */
export interface AgentBridgeStatus {
  hermes: { online: boolean; connected: boolean; port: number; lastSyncedAt: string | null }
  openclaw: { online: boolean; connected: boolean; port: number; lastSyncedAt: string | null }
  syncedItems: { goal: boolean; stages: number; bio: boolean; checkins: number; ways: number }
  mcp: { openclawRegistered: boolean; hermesRegistered: boolean; scriptPath: string }
}

export interface StorageEntry { label: string; path: string; bytes: number; category: 'system' | 'agent' | 'downloads' | 'cache' | 'workspace' }
export interface DownloadItem { name: string; path: string; bytes: number; ext: string; modifiedAt: string }
export interface GitRepoInfo { name: string; path: string; bytes: number; branch: string; dirtyCount: number; remote: string }
export interface SafeCacheTarget { id: string; label: string; path: string; bytes: number }

export interface LaptopStorageReport {
  at: number
  disks: Array<{ fs: string; mount: string; size: number; used: number; avail: number; pct: number }>
  consumers: StorageEntry[]
  downloads: DownloadItem[]
  repos: GitRepoInfo[]
  caches: SafeCacheTarget[]
  totalDownloadsBytes: number
  totalReposBytes: number
  totalCleanableBytes: number
}

export interface CacheCleanResult {
  cleaned: Array<{ id: string; path: string; freedBytes: number }>
  rejected: string[]
  totalFreedBytes: number
}

export interface SecurityPortInfo {
  protocol: string
  bind: string
  port: number
  process: string
  exposed: boolean
}

export interface LaptopSecurityReport {
  at: number
  ports: SecurityPortInfo[]
  exposedCount: number
  localOnlyCount: number
  firewall: { active: boolean; summary: string }
  sshStatus: string
  failedServices: HealthUnit[]
  repos: GitRepoInfo[]
  findings: Array<{ level: 'bad' | 'warn' | 'ok'; text: string }>
}

