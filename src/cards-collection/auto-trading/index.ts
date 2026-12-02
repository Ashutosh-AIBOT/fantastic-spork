import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "auto_trading",
  "folder": "auto-trading",
  "purpose": "Paper-trading backtests, TradingView signal journal & strict drawdown alerts",
  "doneCriterion": "Backtest log & drawdown alerts active in paper mode",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "live_order_placement"
  ],
  "neverAutomated": [
    "unapproved_live_trading"
  ],
  "worldScrapperFamilies": [
    "news"
  ],
  "workflows": [
    "define_strategy",
    "run_backtest",
    "log_paper_trade",
    "check_drawdown"
  ]
}
