import type { ProjectCardType } from './dashboard-contract'

export interface CardBlueprintSpec {
  id: ProjectCardType
  folder: string
  purpose: string
  doneCriterion: string
  costTier: 'tier0_free' | 'tier1_quota'
  monthlyCostCapUsd: number
  approvalActions: readonly string[]
  neverAutomated: readonly string[]
  worldScrapperFamilies: readonly string[]
  workflows: readonly string[]
}
