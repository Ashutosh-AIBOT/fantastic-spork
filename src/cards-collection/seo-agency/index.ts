import type { CardBlueprintSpec } from "../../shared/card-blueprint"

export const CARD_SPEC: CardBlueprintSpec = {
  "id": "seo_agency",
  "folder": "seo-agency",
  "purpose": "Multi-client technical SEO crawls, rank deltas & weekly Markdown/PDF reports",
  "doneCriterion": "Weekly per-client SEO audit generated automatically",
  "costTier": "tier0_free",
  "monthlyCostCapUsd": 0,
  "approvalActions": [
    "send_client_report"
  ],
  "neverAutomated": [
    "auto_modify_client_dns_or_cms"
  ],
  "worldScrapperFamilies": [
    "news",
    "leads"
  ],
  "workflows": [
    "crawl_site",
    "analyze_ranks",
    "build_client_report"
  ]
}
