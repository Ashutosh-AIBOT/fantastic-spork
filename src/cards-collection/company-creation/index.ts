import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "company_creation",
  "folder": "company-creation",
  "purpose": "Incorporation & compliance checklist, document tracking & deadline reminders",
  "doneCriterion": "All compliance milestones dated and tracked",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "portal_submission"
  ],
  "neverAutomated": [
    "auto_file_or_pay_taxes"
  ],
  "worldScrapperFamilies": [
    "companies",
    "events"
  ],
  "workflows": [
    "build_checklist",
    "verify_docs",
    "remind_deadlines"
  ]
}
