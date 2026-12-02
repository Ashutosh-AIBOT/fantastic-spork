import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "content_creation",
  "folder": "content-creation",
  "purpose": "Research trends -> script -> free-first voiceover -> ffmpeg video -> QA -> private upload",
  "doneCriterion": "3 videos/week rendered at $0",
  "costTier": "tier1_quota",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "public_publish",
    "youtube_upload"
  ],
  "neverAutomated": [
    "auto_public_upload",
    "copyrighted_media"
  ],
  "worldScrapperFamilies": [
    "news"
  ],
  "workflows": [
    "research_trends",
    "generate_script",
    "render_clip",
    "qa_and_upload_private"
  ]
}
