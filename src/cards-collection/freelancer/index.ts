import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "freelance",
  "folder": "freelancer",
  "purpose": "Client communication, deliverables & human-like auto-replies across connected channels",
  "doneCriterion": "Zero missed client messages; replies drafted or sent per policy",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "send_reply_when_draft_only"
  ],
  "neverAutomated": [
    "auto_accept_contracts"
  ],
  "worldScrapperFamilies": [
    "leads",
    "jobs"
  ],
  "workflows": [
    "sync_channels",
    "draft_or_send_reply",
    "daily_client_digest"
  ]
}
