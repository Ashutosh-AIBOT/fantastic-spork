import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "blog_writing",
  "folder": "blog-writing",
  "purpose": "SEO keyword clustering, long-form drafting, fact-check & CMS scheduling",
  "doneCriterion": "2 SEO-checked posts/week ready for publish",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "publish_post"
  ],
  "neverAutomated": [
    "unreviewed_ai_publish",
    "fabricated_citations"
  ],
  "worldScrapperFamilies": [
    "news"
  ],
  "workflows": [
    "cluster_keywords",
    "draft_article",
    "seo_fact_check",
    "schedule_cms"
  ]
}
