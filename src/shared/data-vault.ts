export type VaultBackendType = 'github' | 'huggingface' | 'local'

export type VaultBackendConfig =
  | { id: string; type: 'github'; repo: string; account: string; branch?: string }
  | { id: string; type: 'huggingface'; repo: string; account?: string }
  | { id: string; type: 'local'; dir: string }

export interface VaultConfigFile {
  backends: VaultBackendConfig[]
  lastBackupAt?: string
  lastBackupLabel?: string
  lastBackupOk?: boolean
  lastBackupNote?: string
}

export interface VaultSnapshotSummary {
  id: string
  createdAt: string
  label?: string
  totalFiles: number
  totalBytes: number
  backend: string
}

export interface VaultStatus {
  initialized: boolean
  keyId: string | null
  hasHfToken: boolean
  backends: VaultBackendConfig[]
  lastBackupAt?: string
  lastBackupLabel?: string
  lastBackupOk?: boolean
  lastBackupNote?: string
  snapshotsByBackend: Record<string, VaultSnapshotSummary[]>
  backendErrors?: Record<string, string>
}

export interface VaultBackupRunResult {
  ok: boolean
  snapshotId?: string
  filesCount: number
  skippedCount: number
  totalBytes: number
  redactedCount: number
  uploadedObjects: number
  backends: string[]
  errors: string[]
}

export interface VaultVerifyRunResult {
  snapshotId: string
  ok: boolean
  checkedObjects: number
  missing: string[]
  corrupt: string[]
}

export interface VaultRestoreRunResult {
  snapshotId: string
  targetDir: string
  restoredFiles: number
  totalBytes: number
}

export interface VaultMorningSummary {
  ran: boolean
  ok: boolean
  snapshotId?: string
  filesCount?: number
  backends?: string[]
  note?: string
}
