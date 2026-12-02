import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "youtube_channel",
  "folder": "youtube-channel",
  "purpose": "Channel strategy, CTR/retention audit, upload queue & sponsor CRM",
  "doneCriterion": "Weekly channel audit shipped & upload queue stocked",
  "costTier": "tier1_quota",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "publish_video",
    "reply_comment"
  ],
  "neverAutomated": [
    "auto_reply_spam",
    "view_sub_botting"
  ],
  "worldScrapperFamilies": [
    "news"
  ],
  "workflows": [
    "audit_ctr_retention",
    "plan_topics",
    "queue_uploads",
    "track_sponsors"
  ]
}
