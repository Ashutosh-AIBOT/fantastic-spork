import type { CardLevelId } from '../../shared/card-levels'

export type SkillOriginLayer = CardLevelId

export type FileActor = 'user' | 'xomni-local' | 'external-mcp'

export type CardXomniFileName =
  | 'guardrails.md'
  | 'inherited-skills.md'
  | 'evening-issues.md'
  | 'focus-priorities.json'
  | 'custom-rules.md'
  | 'mcp-suggestions.md'

export interface CardXomniFileEntry {
  name: CardXomniFileName
  readOnlyForMcp: boolean
  appendOnlyForMcp: boolean
  exists: boolean
  sizeBytes: number
  updatedAt: string | null
  description: string
}

export interface SkillCandidate {
  id?: string
  title?: string
  originCardId: string
  originLayer: SkillOriginLayer
  parentCardId: string
  cardType: string
  domain: string
  cue: string
  lesson: string
  evidence: string
  trajectoryClosed: boolean
  fellBack: boolean
  verifiedRuns: number
  childCardIds?: string[]
  closedTrajectories?: number
  sourceCaseIds?: string[]
  containsPrivatePersonData?: boolean
  domainGeneral?: boolean
}

export interface PromotionGateChecks {
  hasCueLessonEvidence: boolean
  trajectoryClosed: boolean
  nonTrivial: boolean
  noFallbackRegression: boolean
  verifiedEvidenceBar: boolean
  noPrivateLeak: boolean
}

export interface PromotionGateResult {
  passed: boolean
  targetLayer: SkillOriginLayer
  checks: PromotionGateChecks
  reasons: string[]
}

export interface VaultSkillRecord {
  id: string
  parentScope: string
  originCardId: string
  originLayer: SkillOriginLayer
  parentCardId: string
  cardType: string
  domain: string
  source_case_ids: string[]
  cue: string
  lesson: string
  evidence: string
  verifiedRuns: number
  retired: boolean
  createdAt: string
  updatedAt: string
}

export interface EveningIssueEntry {
  id: string
  date: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  issue: string
  rootCause: string
  fixApplied?: string
  fixProposed?: string
  status: 'open' | 'fixed' | 'proposed' | 'dismissed'
}

export interface McpSuggestionEntry {
  id: string
  callerAgent: string
  at: string
  rule: string
  rationale?: string
  status: 'pending' | 'adopted' | 'rejected'
  decisionNote?: string
}

export interface FocusScoreEntry {
  date: string
  focusScore: number
  completedTasks: number
  totalTasks: number
  blockers: number
  note?: string
}

export interface FocusSummary {
  cardId: string
  rolling7dAvg: number
  rolling30dAvg: number
  latestScore: number | null
  trend: 'up' | 'flat' | 'down'
  priorities: string[]
  entries: FocusScoreEntry[]
}
