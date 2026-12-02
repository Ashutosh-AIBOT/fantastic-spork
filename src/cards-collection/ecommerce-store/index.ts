import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "ecommerce_store",
  "folder": "ecommerce-store",
  "purpose": "Storefront catalog, inventory alerts, order replies & ticket triage",
  "doneCriterion": "Zero unnoticed stockouts and timely order reply drafts",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "issue_refund",
    "change_price",
    "send_customer_reply"
  ],
  "neverAutomated": [
    "auto_refund"
  ],
  "worldScrapperFamilies": [
    "companies",
    "news"
  ],
  "workflows": [
    "check_stock",
    "draft_order_reply",
    "triage_tickets"
  ]
}
