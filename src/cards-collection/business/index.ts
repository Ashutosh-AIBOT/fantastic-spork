import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "business",
  "folder": "business",
  "purpose": "Small-business ops cockpit: inbox, revenue/expense brief & follow-ups",
  "doneCriterion": "Daily ops brief generated with zero missed follow-ups",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "send_outgoing_email"
  ],
  "neverAutomated": [
    "move_money",
    "certified_tax_advice"
  ],
  "worldScrapperFamilies": [
    "companies",
    "leads",
    "news"
  ],
  "workflows": [
    "ingest_ops",
    "summarize_cashflow",
    "triage_followups",
    "daily_brief"
  ]
}
