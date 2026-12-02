import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "web_agency",
  "folder": "web-agency",
  "purpose": "Client repo/deploy digests, uptime alerts, scope & milestone invoice drafts",
  "doneCriterion": "Daily deploy digest and milestone-linked invoice drafts",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "trigger_deploy",
    "send_invoice"
  ],
  "neverAutomated": [
    "auto_prod_deploy_without_approval"
  ],
  "worldScrapperFamilies": [
    "leads",
    "jobs"
  ],
  "workflows": [
    "digest_prs_deploys",
    "check_uptime",
    "draft_invoice"
  ]
}
