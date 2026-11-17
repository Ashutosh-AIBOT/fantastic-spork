import type { ProjectCardType } from './dashboard-contract'

export interface CardTypeOption {
  id: ProjectCardType
  /** Folder name in src/cards-collection. */
  folder: string
  label: string
  description: string
  accent: string
}

/** The card types a user can create. Each maps to one folder in src/cards-collection (new types start as copies of the base card). */
export const CARD_TYPES: readonly CardTypeOption[] = [
  { id: 'freelance', folder: 'freelancer', label: '💼 Freelancing Project', accent: '255, 85, 0',
    description: 'Client communication (Slack/Teams/WhatsApp), deliverables, contract milestones & auto-replies.' },
  { id: 'content_creation', folder: 'content-creation', label: '🎬 Content Creation', accent: '139, 92, 246',
    description: 'Draft, schedule and publish posts and media with a calendar and brand voice.' },
  { id: 'knowledge_scraper', folder: 'domain-scraper', label: '🔍 Auto Knowledge Scraper', accent: '16, 185, 129',
    description: 'Passive C++ Chromium network sniffer, auth token vault, DOM crawling & topic delta ledger.' },
  { id: 'auto_job_apply', folder: 'auto-job-apply', label: '📨 Auto Job Apply', accent: '59, 130, 246',
    description: 'Find matching jobs, fill applications from a saved profile and track each one.' },
  { id: 'domain_scraper', folder: 'domain-scraper', label: '🕸️ Domain Scraper', accent: '234, 179, 8',
    description: 'Collect public data from chosen domains on a schedule, kept per card.' },
  { id: 'social_media', folder: 'social-media', label: '📣 Social Media', accent: '236, 72, 153',
    description: 'Watch and post across social accounts, each account in its own session.' },
  { id: 'website_scraping', folder: 'website-scraping', label: '🌐 Website Scraping', accent: '14, 165, 233',
    description: 'Read public pages of chosen websites 2-5 times a day and keep only the latest items per card.' },
  { id: 'blog_writing', folder: 'blog-writing', label: '📝 Blog Writing', accent: '168, 85, 247',
    description: 'Research topics, draft and publish blog posts. Earns from ads, sponsors and affiliate links.' },
  { id: 'business', folder: 'business', label: '🏢 Business', accent: '245, 158, 11',
    description: 'Run a small business: customers, offers, money in and out, tasks and reports.' },
  { id: 'company_creation', folder: 'company-creation', label: '🏛️ Company Creation', accent: '100, 116, 139',
    description: 'Plan and register a company: name, papers, tax, bank account and a launch checklist.' },
  { id: 'youtube_channel', folder: 'youtube-channel', label: '▶️ YouTube Channel', accent: '239, 68, 68',
    description: 'Plan videos, scripts and uploads for a channel. Earns from ads, sponsors and affiliate links.' },
  { id: 'affiliate_marketing', folder: 'affiliate-marketing', label: '🔗 Affiliate Marketing', accent: '34, 197, 94',
    description: 'Find products to promote, publish reviews and track clicks and commissions.' },
  { id: 'ecommerce_store', folder: 'ecommerce-store', label: '🛒 Online Store', accent: '249, 115, 22',
    description: 'Run an online store: products, orders, suppliers and customer messages.' },
  { id: 'online_courses', folder: 'online-courses', label: '🎓 Online Courses', accent: '99, 102, 241',
    description: 'Plan, record and sell a course. Track students and income.' },
  { id: 'lead_generation', folder: 'lead-generation', label: '🎯 Lead Generation', accent: '236, 72, 153',
    description: 'Find and qualify leads for a service and keep a simple pipeline.' },
  { id: 'seo_agency', folder: 'seo-agency', label: '📈 SEO & Marketing Agency', accent: '20, 184, 166',
    description: 'Audit sites, track rankings and report results for marketing clients.' },
  { id: 'newsletter', folder: 'newsletter', label: '📬 Newsletter', accent: '217, 70, 239',
    description: 'Write and grow a newsletter. Earns from paid subscribers and sponsors.' },
  { id: 'saas_startup', folder: 'saas-startup', label: '🚀 SaaS / App Startup', accent: '56, 189, 248',
    description: 'Build and launch a software product: ideas, code, launch and first customers.' }
]
