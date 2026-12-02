import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "newsletter",
  "folder": "newsletter",
  "purpose": "Link curation from Knowledge Desk, issue drafting, A/B subjects & open tracking",
  "doneCriterion": "1 issue/week drafted and scheduled on cadence",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "send_newsletter"
  ],
  "neverAutomated": [
    "send_to_unconsented_list"
  ],
  "worldScrapperFamilies": [
    "news"
  ],
  "workflows": [
    "curate_links",
    "draft_issue",
    "ab_subject_check",
    "schedule_send"
  ]
}
