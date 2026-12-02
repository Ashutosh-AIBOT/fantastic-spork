import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "domain_flipping",
  "folder": "domain-flipping",
  "purpose": "Expired domain filtering, RDAP/WHOIS lookup, valuation & resale ledger",
  "doneCriterion": "Weekly scored shortlist with trademark check",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "bid_or_purchase_domain"
  ],
  "neverAutomated": [
    "auto_bid",
    "trademark_infringement"
  ],
  "worldScrapperFamilies": [
    "companies",
    "news"
  ],
  "workflows": [
    "filter_expired",
    "score_valuation",
    "check_trademark",
    "update_ledger"
  ]
}
