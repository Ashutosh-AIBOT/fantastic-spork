import type { HostInfo } from './laptop-host'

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
export interface LaptopStatus { health: HealthSnapshot; agents: DetectedAgent[]; /** Which computer this is (OS, distro, package managers). */ host?: HostInfo }

/** State of the A2A bridge connecting Xomni & the Profile Card with Hermes and OpenClaw. */
export interface AgentBridgeStatus {
  hermes: { online: boolean; connected: boolean; port: number; lastSyncedAt: string | null }
  openclaw: { online: boolean; connected: boolean; port: number; lastSyncedAt: string | null }
  syncedItems: { goal: boolean; stages: number; bio: boolean; checkins: number; ways: number }
  mcp: { openclawRegistered: boolean; hermesRegistered: boolean; opencodeRegistered?: boolean; scriptPath: string }
}

export interface StorageEntry { label: string; path: string; bytes: number; category: 'system' | 'agent' | 'downloads' | 'cache' | 'workspace' }
export interface DownloadItem { name: string; path: string; bytes: number; ext: string; modifiedAt: string }
export interface GitRepoInfo {
  name: string
  path: string
  bytes: number
  branch: string
  dirtyCount: number
  remote: string
  hasRemote: boolean
  aheadCount: number
  stashCount: number
  lastCommitAt: string | null
  safeToDelete: boolean
  /** Cleanup Advisor v2: what is NOT on the remote yet (other unpushed branches, env/key files…); empty when fully backed up. */
  backupMissing?: string[]
}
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

export type MalwareScanMode = 'mini' | 'targeted' | 'full'
export type MalwareFindingLevel = 'CRITICAL' | 'HIGH' | 'CHECK' | 'LOGIN' | 'INFO'

export interface MalwareFinding {
  id: string
  level: MalwareFindingLevel
  categoryId: string
  categoryTitle: string
  tool: string
  path?: string
  summary: string
}

export interface MalwareScanReport {
  at: number
  mode: MalwareScanMode
  durationMs: number
  exitCode: number
  abortedReason?: string
  memAvailableMiB: number | null
  clamavRan: boolean
  iocFileUsed: string | null
  suppressedAllowlistCount: number
  findings: MalwareFinding[]
  counts: { critical: number; high: number; check: number; login: number; info: number }
  toolsRun: string[]
  /** v2 scans: each tool or step that did not run, with the reason (e.g. "not installed: sudo pacman -S clamav"). */
  skipped?: Array<{ tool: string; reason: string }>
  /** Mini v2: files changed since the last Mini, out of all files under the target. */
  changedFiles?: number
  totalFiles?: number
  /** Mini v2: the `.cosmic-quarantine` marker written into a repo with a HIGH finding. */
  quarantinedMarkerPath?: string | null
  /** Full v2: never "clean" — "no known malware found by N engines; confidence X/100". */
  confidence?: { score: number; summary: string; notChecked: string[]; raise: string[] }
}

export interface IocFeedUpdateResult {
  at: number
  iocFilePath: string
  totalIndicators: number
  sources: Array<{ name: string; count: number; ok: boolean; note?: string }>
}

export interface CategoryToolStatus {
  name: string
  installed: boolean
  required: boolean
  installHint: string
  path?: string
}

export interface CategoryCatalogItem {
  id: string
  num: number
  title: string
  threatLevel: 'Critical' | 'High' | 'Medium-High'
  threatTypes: readonly string[]
  tools: CategoryToolStatus[]
  agentEscalationTool: string
}

export interface CategoryScanReport {
  at: number
  categoryId: string
  categoryTitle: string
  durationMs: number
  toolsChecked: CategoryToolStatus[]
  toolsRun: string[]
  findings: MalwareFinding[]
  counts: MalwareScanReport['counts']
}

export interface MalwareAiAnalysis {
  at: number
  escalated: boolean
  usedNim: boolean
  reason: string
  summary: string
  suggestedTools: string[]
}

export interface MalwareAgentToolResult {
  tool: string
  ok: boolean
  summary: string
  output: string
  findingsCount: number
}

export interface DockerSandboxItem {
  id: string
  repoName: string
  repoUrl: string
  quarantinePath: string
  clonedAt: number
  diskFreeMiB: number | null
  lowDiskWarning: boolean
  miniScan: MalwareScanReport | null
  sandboxRan: boolean
  sandboxExitCode: number | null
  sandboxOutput: string
  status: 'quarantined' | 'passed' | 'blocked' | 'promoted' | 'discarded'
  promotedPath?: string
}

export interface DockerSandboxRunRequest {
  repoUrl: string
  command?: string[]
}

export type WorkshopSyncMode = 'upstream-track' | 'yami-fork'

export interface WorkshopRepoEntry {
  name: string
  path: string
  mode: WorkshopSyncMode
  originUrl: string
  upstreamUrl: string | null
  defaultBranch: string
  customBranch: string
  diskBytes: number
  lastSyncedAt: string | null
  lastStatus: 'idle' | 'synced' | 'conflict' | 'blocked' | 'error'
  conflictReport?: string
}

export interface WorkshopSyncResult {
  repoName: string
  path: string
  mode: WorkshopSyncMode
  ok: boolean
  status: 'synced' | 'conflict' | 'blocked' | 'error'
  summary: string
  conflictFiles?: string[]
  conflictReport?: string
  miniScan?: MalwareScanReport
  syncedAt: string
}

export interface WorkshopDiscoverResult {
  updated: number
  repos: WorkshopRepoEntry[]
  notes: string[]
}

export interface ReclaimableTarget {
  id: string
  kind: 'docker-dangling' | 'docker-build-cache' | 'pacman-cache' | 'safe-cache'
  label: string
  bytes: number
  commandHint: string
  requiresElevation?: boolean
}

export interface BackupCleanupPlan {
  at: number
  repos: GitRepoInfo[]
  safeReposCount: number
  reclaimable: ReclaimableTarget[]
  totalSafeReposBytes: number
  totalReclaimableBytes: number
}

export interface BackupCleanupRequest {
  approvedRepoPaths: string[]
  approvedTargetIds: string[]
}

export interface BackupCleanupResult {
  /** Repos moved to the Cosmic trash (restorable for 7 days with `trashId`). */
  deletedRepos: Array<{ path: string; freedBytes: number; trashId?: string }>
  cleanedTargets: Array<{ id: string; freedBytes: number; note?: string }>
  rejected: string[]
  totalFreedBytes: number
}

export type {
  InfectedBranchTriageItem,
  MorningRoutineReport,
  MorningTimerStatus
} from './laptop-routine'


