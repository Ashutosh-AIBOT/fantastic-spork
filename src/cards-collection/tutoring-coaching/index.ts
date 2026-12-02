import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "tutoring_coaching",
  "folder": "tutoring-coaching",
  "purpose": "Session prep notes, homework tracking, attendance & fee reminder drafts",
  "doneCriterion": "Every session has prep notes and zero unbilled sessions",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "send_student_or_parent_msg"
  ],
  "neverAutomated": [
    "store_unnecessary_minor_pii"
  ],
  "worldScrapperFamilies": [
    "leads",
    "events"
  ],
  "workflows": [
    "prepare_lesson_notes",
    "track_homework",
    "draft_fee_reminder"
  ]
}
