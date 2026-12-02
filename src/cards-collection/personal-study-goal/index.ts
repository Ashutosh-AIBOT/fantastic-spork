import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "personal_study_goal",
  "folder": "personal-study-goal",
  "purpose": "Dedicated goal workspace (Merchant Navy, DSA, System Design) with daily roadmap",
  "doneCriterion": "Daily study targets & notes tracked inside isolated card",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "none_local_only"
  ],
  "neverAutomated": [
    "overwrite_user_notes_without_backup"
  ],
  "worldScrapperFamilies": [
    "news",
    "events"
  ],
  "workflows": [
    "plan_study_blocks",
    "track_practice",
    "daily_goal_summary"
  ]
}
