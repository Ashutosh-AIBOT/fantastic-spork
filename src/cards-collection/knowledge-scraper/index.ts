import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "knowledge_scraper",
  "folder": "knowledge-scraper",
  "purpose": "Passive capture of allowlisted pages & feeds into deduplicated knowledge ledger",
  "doneCriterion": "Daily deduplicated entries indexed with zero duplicates",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "add_allowlist_domain"
  ],
  "neverAutomated": [
    "capture_banking_or_passwords",
    "store_raw_tokens"
  ],
  "worldScrapperFamilies": [
    "news",
    "companies"
  ],
  "workflows": [
    "capture_delta",
    "dedupe_hash",
    "summarize_and_index"
  ]
}
