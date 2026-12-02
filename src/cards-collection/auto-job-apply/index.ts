import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "auto_job_apply",
  "folder": "auto-job-apply",
  "purpose": "Match jobs across portals, tailor applications from saved profile & track pipeline",
  "doneCriterion": "Targeted matching applications tracked daily",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "final_application_submit"
  ],
  "neverAutomated": [
    "spam_unmatched_apply"
  ],
  "worldScrapperFamilies": [
    "jobs",
    "companies"
  ],
  "workflows": [
    "scan_portals",
    "match_profile",
    "draft_apply",
    "track_status"
  ]
}
