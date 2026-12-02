import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "exam_prep",
  "folder": "exam-prep",
  "purpose": "Syllabus mapping, spaced-repetition schedule, mock error analysis & drills",
  "doneCriterion": "Weekly mock trend tracked & weak topics scheduled",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "none_local_only"
  ],
  "neverAutomated": [
    "auto_submit_live_exam"
  ],
  "worldScrapperFamilies": [
    "events",
    "news"
  ],
  "workflows": [
    "map_syllabus",
    "schedule_srs",
    "analyze_mock_errors"
  ]
}
