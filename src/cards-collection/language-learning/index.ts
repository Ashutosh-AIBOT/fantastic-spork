import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "language_learning",
  "folder": "language-learning",
  "purpose": "Daily 20-min immersion, SRS flashcards, Whisper/TTS pronunciation loop",
  "doneCriterion": "Daily streak and vocabulary retention logged",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "none_local_only"
  ],
  "neverAutomated": [
    "paid_tutor_booking_without_approval"
  ],
  "worldScrapperFamilies": [
    "news"
  ],
  "workflows": [
    "serve_flashcards",
    "check_pronunciation",
    "log_streak"
  ]
}
