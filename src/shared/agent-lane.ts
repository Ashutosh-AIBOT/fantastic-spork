/** Shared shapes of the agent lane (docs/superpowers/specs/2026-11-29-agent-self-improvement-lane-design.md). */
export type TicketStatus = 'proposed' | 'approved' | 'rejected' | 'running' | 'committed' | 'dropped'
export interface LaneTicket { id: string; title: string; why: string; evidence: string; allowedPaths: string[]; status: TicketStatus; createdAt: string; approvedAt?: string; branch?: string; commit?: string; note?: string }
export interface LaneBranch { branch: string; sha: string; date: string; subject: string; files: string[]; stat: string; /** Commits not in main yet; 0 = already merged. */ ahead: number }
export interface LaneState { available: boolean; reason?: string; enabled: boolean; failStreak: number; tickets: LaneTicket[]; branches: LaneBranch[]; maxPerDay: number; maxBranches: number }
export type LaneAct =
  | { action: 'enable'; on: boolean }
  | { action: 'propose'; title: string; why: string; evidence?: string; allowedPaths?: string[] }
  | { action: 'approve' | 'reject' | 'run'; id: string }
