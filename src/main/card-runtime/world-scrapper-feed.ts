import type { DashboardProject, ProjectCardType } from '../../shared/dashboard-contract'

export interface WorldScrapperFeedSpec {
  families: readonly string[]
  categories: readonly string[]
  defaultQuery: string
}

export const WORLD_SCRAPPER_FEEDS: Record<ProjectCardType, WorldScrapperFeedSpec> = {
  freelance: { families: ['leads', 'jobs'], categories: ['freelance-marketplaces', 'community-requests'], defaultQuery: 'freelance contract client' },
  smart_ai: { families: ['jobs', 'companies', 'events', 'leads', 'news'], categories: ['*'], defaultQuery: 'daily brief' },
  content_creation: { families: ['news'], categories: ['trending', 'creator-economy', 'ai'], defaultQuery: 'trending tech ai' },
  knowledge_scraper: { families: ['news', 'companies'], categories: ['domains-scrapper'], defaultQuery: 'knowledge updates' },
  auto_job_apply: { families: ['jobs', 'companies'], categories: ['jobs-scrapper'], defaultQuery: 'software engineer remote' },
  domain_scraper: { families: ['news'], categories: ['domains-scrapper'], defaultQuery: 'domain digest' },
  social_media: { families: ['news', 'leads'], categories: ['creator-economy', 'social'], defaultQuery: 'viral social trends' },
  website_scraping: { families: ['news', 'companies'], categories: ['website-scrapers'], defaultQuery: 'page updates' },
  blog_writing: { families: ['news'], categories: ['seo', 'writing', 'ai'], defaultQuery: 'seo blog topics' },
  business: { families: ['companies', 'leads', 'news'], categories: ['smb', 'ops'], defaultQuery: 'business leads ops' },
  company_creation: { families: ['companies', 'events'], categories: ['incorporation', 'compliance'], defaultQuery: 'company registration compliance' },
  youtube_channel: { families: ['news'], categories: ['youtube', 'creator-economy'], defaultQuery: 'youtube trends ctr' },
  affiliate_marketing: { families: ['leads', 'news'], categories: ['affiliate', 'saas'], defaultQuery: 'affiliate offers' },
  ecommerce_store: { families: ['companies', 'news'], categories: ['ecommerce', 'retail'], defaultQuery: 'ecommerce store orders' },
  online_courses: { families: ['news', 'events'], categories: ['edtech', 'courses'], defaultQuery: 'online course topics' },
  lead_generation: { families: ['leads', 'companies'], categories: ['b2b', 'startup'], defaultQuery: 'b2b leads decision makers' },
  seo_agency: { families: ['news', 'leads'], categories: ['seo', 'marketing'], defaultQuery: 'seo algorithm rankings' },
  newsletter: { families: ['news'], categories: ['newsletters', 'ai', 'tech'], defaultQuery: 'weekly curated news' },
  saas_startup: { families: ['companies', 'leads', 'news'], categories: ['saas', 'startups'], defaultQuery: 'saas launches feedback' },
  auto_trading: { families: ['news'], categories: ['markets', 'equities'], defaultQuery: 'market signals risk' },
  crypto_trading: { families: ['news'], categories: ['crypto', 'defi'], defaultQuery: 'crypto market signals' },
  dropshipping: { families: ['companies', 'news'], categories: ['suppliers', 'ecommerce'], defaultQuery: 'winning products suppliers' },
  print_on_demand: { families: ['news'], categories: ['pod', 'design-trends'], defaultQuery: 'print on demand niches' },
  tutoring_coaching: { families: ['leads', 'events'], categories: ['education', 'coaching'], defaultQuery: 'tutoring students' },
  web_agency: { families: ['leads', 'jobs'], categories: ['web-dev', 'freelance'], defaultQuery: 'web agency client projects' },
  virtual_assistant: { families: ['jobs', 'leads'], categories: ['remote-ops', 'admin'], defaultQuery: 'virtual assistant tasks' },
  bug_bounty: { families: ['news'], categories: ['security', 'bug-bounty', 'cve'], defaultQuery: 'security advisories cve' },
  podcast: { families: ['news', 'events'], categories: ['podcasts', 'interviews'], defaultQuery: 'podcast guests trends' },
  domain_flipping: { families: ['companies', 'news'], categories: ['domains', 'auctions'], defaultQuery: 'domain valuation trends' },
  exam_prep: { families: ['events', 'news'], categories: ['exams', 'syllabus'], defaultQuery: 'exam schedule practice' },
  language_learning: { families: ['news'], categories: ['languages'], defaultQuery: 'language immersion' },
  coding_skills: { families: ['news', 'jobs'], categories: ['algorithms', 'system-design'], defaultQuery: 'coding interview practice' },
  research_study: { families: ['news'], categories: ['arxiv', 'papers', 'research'], defaultQuery: 'research papers synthesis' },
  personal_study_goal: { families: ['news', 'events'], categories: ['study', 'technology', 'maritime'], defaultQuery: 'study goals roadmap' }
}

/** Pulls profile-scoped WorldScrapper / Knowledge deltas for one L12 card without duplicating scrapers. */
export async function readCardWorldFeed(
  project: Pick<DashboardProject, 'id' | 'cardType' | 'name' | 'description'>,
  deps: {
    searchKnowledge?: (query: string, limit: number) => Promise<unknown[]>
    listDesk?: (limit: number) => Array<{ title: string; source?: string; url?: string }>
  },
  opts?: { query?: string; limit?: number }
): Promise<{ cardType: ProjectCardType; spec: WorldScrapperFeedSpec; items: string[] }> {
  const cardType = (project.cardType ?? 'freelance') as ProjectCardType
  const spec = WORLD_SCRAPPER_FEEDS[cardType] ?? WORLD_SCRAPPER_FEEDS.freelance
  const limit = Math.max(1, Math.min(20, opts?.limit ?? 8))
  const query = opts?.query?.trim() || `${project.name} ${spec.defaultQuery}`.trim()
  const kRows = deps.searchKnowledge ? await deps.searchKnowledge(query, limit).catch(() => []) : []
  const deskRows = deps.listDesk ? deps.listDesk(limit) : []
  const items = [
    ...kRows.map((r) => {
      const o = r as Record<string, unknown>
      return `${String(o.title ?? '')}${o.site ? ` (${String(o.site)})` : ''}${o.url ? ` — ${String(o.url)}` : ''}`.trim()
    }),
    ...deskRows.map((d) => `${d.title}${d.source ? ` (${d.source})` : ''}${d.url ? ` — ${d.url}` : ''}`.trim())
  ].filter(Boolean).slice(0, limit)
  return { cardType, spec, items }
}
