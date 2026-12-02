import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "online_courses",
  "folder": "online-courses",
  "purpose": "Curriculum outlines, lesson media assembly, student Q&A drafts & funnel stats",
  "doneCriterion": "1 lesson/week shipped and Q&A drafted on time",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "publish_lesson",
    "send_student_reply"
  ],
  "neverAutomated": [
    "promise_income_outcomes"
  ],
  "worldScrapperFamilies": [
    "news",
    "events"
  ],
  "workflows": [
    "outline_module",
    "render_lesson",
    "draft_student_qa",
    "track_funnel"
  ]
}
