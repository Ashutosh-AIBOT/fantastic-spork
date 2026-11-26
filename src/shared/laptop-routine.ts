import type { MalwareScanReport } from './laptop'

import type { VaultMorningSummary } from './data-vault'

export interface MorningRoutineReport {
  date: string
  startedAt: string
  finishedAt: string
  trigger: 'systemd' | 'startup-catchup' | 'manual'
  syncSummary: {
    totalRepos: number
    syncedCount: number
    conflictCount: number
    blockedCount: number
    errorCount: number
    notes: string[]
  }
  miniScan: MalwareScanReport
  cleanupProposal: {
    safeReposCount: number
    totalSafeReposBytes: number
    reclaimableCount: number
    totalReclaimableBytes: number
    sampleSafeRepos: Array<{ name: string; path: string; bytes: number }>
  }
  weeklyFullScanDue: boolean
  /** Cosmic-trash items past their 7 days that this run emptied. */
  trashPurged?: number
  weeklyFullScanNote?: string
  vaultBackup?: VaultMorningSummary
  cardActivityStats?: { totalEventsToday: number; activeCardsCount: number }
  requiresUserApproval: boolean
}

export interface MorningTimerStatus {
  installed: boolean
  enabled: boolean
  active: boolean
  servicePath: string
  timerPath: string
  onCalendar: string
  note?: string
}

export interface InfectedBranchTriageItem {
  repoName: string
  repoPath: string | null
  exists: boolean
  currentBranch: string | null
  infectedBranches: string[]
  dirtyCount: number
  recommendedCommands: string[]
  status: 'clean' | 'needs-triage' | 'not-found'
}
