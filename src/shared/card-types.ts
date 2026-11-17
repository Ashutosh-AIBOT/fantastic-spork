import type { ProjectCardType } from './dashboard-contract'

export interface CardTypeOption {
  id: ProjectCardType
  /** Folder name in src/cards-collection. */
  folder: string
  label: string
  description: string
  accent: string
}

/** The card types a user can create. Each maps to one folder in src/cards-collection. */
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
    description: 'Watch and post across social accounts, each account in its own session.' }
]
