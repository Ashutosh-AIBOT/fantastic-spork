import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "affiliate_marketing",
  "folder": "affiliate-marketing",
  "purpose": "Discover high-commission offers, draft disclosures & track CTR/payouts",
  "doneCriterion": "Weekly top-5 offers with tracked clicks and payouts",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "publish_affiliate_links"
  ],
  "neverAutomated": [
    "undisclosed_affiliate_links",
    "fake_reviews"
  ],
  "worldScrapperFamilies": [
    "leads",
    "news"
  ],
  "workflows": [
    "scan_offers",
    "draft_comparison",
    "track_clicks_payouts"
  ]
}
