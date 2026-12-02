import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "podcast",
  "folder": "podcast",
  "purpose": "Guest research briefs, outreach drafts, ffmpeg audio cleanup & show notes",
  "doneCriterion": "1 episode/week edited with show notes & clips",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "publish_episode",
    "send_guest_outreach"
  ],
  "neverAutomated": [
    "auto_publish_unedited_audio"
  ],
  "worldScrapperFamilies": [
    "news",
    "events"
  ],
  "workflows": [
    "research_guest",
    "clean_audio_ffmpeg",
    "generate_show_notes"
  ]
}
