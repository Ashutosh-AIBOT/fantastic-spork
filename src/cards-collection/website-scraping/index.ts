import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "website_scraping",
  "folder": "website-scraping",
  "purpose": "Monitor public pages 2-5x/day for structural/content diffs & alerts",
  "doneCriterion": "Diffs delivered within 1 check cycle with <2% false alerts",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "add_target_url"
  ],
  "neverAutomated": [
    "ignore_robots_txt",
    "bypass_captcha"
  ],
  "worldScrapperFamilies": [
    "news",
    "companies"
  ],
  "workflows": [
    "fetch_page",
    "normalize_dom",
    "compute_diff",
    "send_digest"
  ]
}
