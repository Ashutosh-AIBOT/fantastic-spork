import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "dropshipping",
  "folder": "dropshipping",
  "purpose": "Product margin validation, supplier stock sync & delayed-shipment alerts",
  "doneCriterion": "Margin-verified product list produced weekly",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "publish_listing",
    "send_customer_alert"
  ],
  "neverAutomated": [
    "trademarked_or_unverified_claims"
  ],
  "worldScrapperFamilies": [
    "companies",
    "news"
  ],
  "workflows": [
    "scan_products",
    "calculate_margin",
    "check_supplier_stock"
  ]
}
