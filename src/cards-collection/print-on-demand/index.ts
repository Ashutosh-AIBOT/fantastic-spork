import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "print_on_demand",
  "folder": "print-on-demand",
  "purpose": "Niche trend discovery, design briefs, mockup metadata & SEO tags",
  "doneCriterion": "Approved POD listings drafted weekly",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "publish_listing"
  ],
  "neverAutomated": [
    "copyrighted_or_trademarked_art"
  ],
  "worldScrapperFamilies": [
    "news"
  ],
  "workflows": [
    "find_niches",
    "create_brief",
    "generate_seo_tags"
  ]
}
