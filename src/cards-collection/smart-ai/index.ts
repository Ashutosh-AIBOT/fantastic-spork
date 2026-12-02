import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "smart_ai",
  "folder": "smart-ai",
  "purpose": "Profile Home L11 coordinator: reads logs/processes, kills stalled runs, delegates via A2A",
  "doneCriterion": "All owned L12 cards observable and delegated cleanly",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "destructive_laptop_cleanup",
    "permanent_card_delete"
  ],
  "neverAutomated": [
    "direct_child_card_mutation"
  ],
  "worldScrapperFamilies": [
    "jobs",
    "companies",
    "events",
    "leads",
    "news"
  ],
  "workflows": [
    "inspect_architecture",
    "read_full_logs",
    "delegate_task",
    "kill_process"
  ]
}
