import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "bug_bounty",
  "folder": "bug-bounty",
  "purpose": "In-scope program recon, passive endpoint diffing & PoC report drafts",
  "doneCriterion": "100% requests restricted to signed-off scope allowlist",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "submit_bounty_report"
  ],
  "neverAutomated": [
    "out_of_scope_requests",
    "destructive_exploitation"
  ],
  "worldScrapperFamilies": [
    "news"
  ],
  "workflows": [
    "import_scope",
    "passive_recon_diff",
    "draft_poc_report"
  ]
}
