import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "coding_skills",
  "folder": "coding-skills",
  "purpose": "Daily coding drills, complexity/edge-case review & monthly project milestones",
  "doneCriterion": "Daily problem logged & project milestones tracked",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "push_public_repo"
  ],
  "neverAutomated": [
    "auto_submit_contest_code"
  ],
  "worldScrapperFamilies": [
    "news",
    "jobs"
  ],
  "workflows": [
    "pick_daily_problem",
    "review_complexity",
    "track_project_milestone"
  ]
}
