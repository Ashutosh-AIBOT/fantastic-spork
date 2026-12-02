import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "virtual_assistant",
  "folder": "virtual-assistant",
  "purpose": "Inbox triage, meeting prep briefs, checklists & daily executive summary",
  "doneCriterion": "Inbox triaged and meeting briefs ready on schedule",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "send_email",
    "send_calendar_invite"
  ],
  "neverAutomated": [
    "auto_commit_financial_spend"
  ],
  "worldScrapperFamilies": [
    "jobs",
    "leads"
  ],
  "workflows": [
    "triage_inbox",
    "prep_meeting_brief",
    "daily_summary"
  ]
}
