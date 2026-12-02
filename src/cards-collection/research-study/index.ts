import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "research_study",
  "folder": "research-study",
  "purpose": "arXiv/Semantic Scholar paper ingestion, Knowledge synthesis & weekly memo",
  "doneCriterion": "Weekly synthesis memo with verified paper citations",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "publish_external_note"
  ],
  "neverAutomated": [
    "fabricated_citations"
  ],
  "worldScrapperFamilies": [
    "news"
  ],
  "workflows": [
    "ingest_papers",
    "synthesize_notes",
    "build_weekly_memo"
  ]
}
