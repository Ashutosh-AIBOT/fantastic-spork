import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "saas_startup",
  "folder": "saas-startup",
  "purpose": "Product ops: Sentry errors, GitHub PRs, read-only MRR/churn & release notes",
  "doneCriterion": "Daily MRR/churn/bug brief generated cleanly",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "merge_pr",
    "release_deploy",
    "email_users"
  ],
  "neverAutomated": [
    "auto_deploy_production"
  ],
  "worldScrapperFamilies": [
    "companies",
    "leads",
    "news"
  ],
  "workflows": [
    "ingest_errors",
    "triage_bugs",
    "draft_release_notes",
    "mrr_brief"
  ]
}
