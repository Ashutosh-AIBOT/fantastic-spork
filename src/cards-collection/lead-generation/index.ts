import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "lead_generation",
  "folder": "lead-generation",
  "purpose": "ICP prospecting, public enrichment, lead scoring & rate-limited outreach drafts",
  "doneCriterion": "Qualified leads scored weekly with reply rate tracked",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "send_outbound_message"
  ],
  "neverAutomated": [
    "scrape_private_data",
    "unconsented_bulk_blast"
  ],
  "worldScrapperFamilies": [
    "leads",
    "companies"
  ],
  "workflows": [
    "collect_icp",
    "dedupe_score",
    "draft_outreach",
    "track_replies"
  ]
}
