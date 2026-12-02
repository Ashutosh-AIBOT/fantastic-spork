import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "social_media",
  "folder": "social-media",
  "purpose": "Multi-account social growth with draft-first posts, threads & reply queue",
  "doneCriterion": "5 approved posts/week + daily reply queue cleared",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "publish_post",
    "send_reply"
  ],
  "neverAutomated": [
    "bulk_follow_like",
    "auto_dm_spam"
  ],
  "worldScrapperFamilies": [
    "news",
    "leads"
  ],
  "workflows": [
    "trend_scan",
    "draft_post",
    "qa_check",
    "scheduled_publish"
  ]
}
