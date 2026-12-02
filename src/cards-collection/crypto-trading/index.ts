import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "crypto_trading",
  "folder": "crypto-trading",
  "purpose": "CoinGecko/on-chain research, read-only portfolio PnL & risk stop-loss journal",
  "doneCriterion": "Daily portfolio PnL & risk brief generated",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "testnet_or_live_order"
  ],
  "neverAutomated": [
    "withdraw_permissions",
    "auto_live_trade"
  ],
  "worldScrapperFamilies": [
    "news"
  ],
  "workflows": [
    "fetch_signals",
    "evaluate_risk",
    "update_journal"
  ]
}
