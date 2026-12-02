import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "domain_scraper",
  "folder": "domain-scraper",
  "purpose": "System Domains-Lord crawler for public domain sections",
  "doneCriterion": "Fresh public domain sources indexed per schedule",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "modify_domain_catalog"
  ],
  "neverAutomated": [
    "bypass_paywall_or_captcha"
  ],
  "worldScrapperFamilies": [
    "news"
  ],
  "workflows": [
    "crawl_public_sites",
    "index_knowledge"
  ]
}
