import type { ProjectCardType } from './dashboard-contract'

export interface CardTypeOption {
  id: ProjectCardType
  /** Folder name in src/cards-collection. */
  folder: string
  label: string
  description: string
  accent: string
  /** True when the card type is built and can be created. The others are shown as Coming soon. */
  ready: boolean
  /** Made only by the system (Domains-Lord): listed in the card sections, never offered when a person creates a card. */
  system?: boolean
}

/** The card types a user can create. Each maps to one folder in src/cards-collection (new types start as copies of the base card). */
export const CARD_TYPES: readonly CardTypeOption[] = [
  { id: 'freelance', folder: 'freelancer', label: '💻 Freelancer Coding Project', accent: '255, 85, 0', ready: true,
    description: 'VS Code / coding workflows, Antigravity extension delegation, client communication, deliverables & contract milestones.' },
  { id: 'smart_ai', folder: 'smart-ai', label: '🏠 Profile Home', accent: '242, 139, 80', ready: true, system: true,
    description: 'The special card of a person: their pages, goal, Xomni, Hermes, Paperclip, OpenClaw and System health. Made by the system; it opens from Home and is not listed in Working Space.' },
  { id: 'content_creation', folder: 'content-creation', label: '🎬 Content Creation', accent: '139, 92, 246', ready: true,
    description: 'Research trending topics, generate LLM scripts/storyboards & render video/short clips in a standalone workspace.' },
  { id: 'knowledge_scraper', folder: 'knowledge-scraper', label: '🔍 Auto Knowledge Scraper', accent: '16, 185, 129', ready: true,
    description: 'Passive C++ Chromium network sniffer, auth token vault, DOM crawling & topic delta ledger.' },
  { id: 'auto_job_apply', folder: 'auto-job-apply', label: '📨 Auto Job Apply', accent: '59, 130, 246', ready: true,
    description: 'Find matching jobs on Naukri, LinkedIn, Internshala and more, fill applications from a saved profile and track each one. Same cockpit as Freelancing, with job portals as powers.' },
  { id: 'domain_scraper', folder: 'domain-scraper', label: '🌐 Domain Scrapper', accent: '234, 179, 8', ready: true, system: true,
    description: 'Reads the public websites of one section of one knowledge domain. Made by the system (Domains-Lord); its websites are on by default.' },
  { id: 'social_media', folder: 'social-media', label: '📣 Social Media', accent: '236, 72, 153', ready: true,
    description: 'Watch and post across social accounts, each account in its own session.' },
  { id: 'website_scraping', folder: 'website-scraping', label: '🌐 Website Scraping', accent: '14, 165, 233', ready: true,
    description: 'Read public pages of chosen websites 2-5 times a day and keep only the latest items per card.' },
  { id: 'blog_writing', folder: 'blog-writing', label: '📝 Blog Writing', accent: '168, 85, 247', ready: true,
    description: 'Research topics, draft and publish blog posts. Earns from ads, sponsors and affiliate links.' },
  { id: 'business', folder: 'business', label: '🏢 Business', accent: '245, 158, 11', ready: true,
    description: 'Run a small business: customers, offers, money in and out, tasks and reports.' },
  { id: 'company_creation', folder: 'company-creation', label: '🏛️ Company Creation', accent: '100, 116, 139', ready: true,
    description: 'Plan and register a company: name, papers, tax, bank account and a launch checklist.' },
  { id: 'youtube_channel', folder: 'youtube-channel', label: '▶️ YouTube Channel', accent: '239, 68, 68', ready: true,
    description: 'Plan videos, scripts and uploads for a channel. Earns from ads, sponsors and affiliate links.' },
  { id: 'affiliate_marketing', folder: 'affiliate-marketing', label: '🔗 Affiliate Marketing', accent: '34, 197, 94', ready: true,
    description: 'Find products to promote, publish reviews and track clicks and commissions.' },
  { id: 'ecommerce_store', folder: 'ecommerce-store', label: '🛒 Online Store', accent: '249, 115, 22', ready: true,
    description: 'Run an online store: products, orders, suppliers and customer messages.' },
  { id: 'online_courses', folder: 'online-courses', label: '🎓 Online Courses', accent: '99, 102, 241', ready: true,
    description: 'Plan, record and sell a course. Track students and income.' },
  { id: 'lead_generation', folder: 'lead-generation', label: '🎯 Lead Generation', accent: '236, 72, 153', ready: true,
    description: 'Find and qualify leads for a service and keep a simple pipeline.' },
  { id: 'seo_agency', folder: 'seo-agency', label: '📈 SEO & Marketing Agency', accent: '20, 184, 166', ready: true,
    description: 'Audit sites, track rankings and report results for marketing clients.' },
  { id: 'newsletter', folder: 'newsletter', label: '📬 Newsletter', accent: '217, 70, 239', ready: true,
    description: 'Write and grow a newsletter. Earns from paid subscribers and sponsors.' },
  { id: 'saas_startup', folder: 'saas-startup', label: '🚀 SaaS / App Startup', accent: '56, 189, 248', ready: true,
    description: 'Build and launch a software product: ideas, code, launch and first customers.' },
  { id: 'auto_trading', folder: 'auto-trading', label: '📈 Auto Trading', accent: '34, 197, 94', ready: true,
    description: 'Plan and watch automated trading with strict risk limits. Paper-trade first; never risk money you cannot lose.' },
  { id: 'crypto_trading', folder: 'crypto-trading', label: '🪙 Crypto Trading', accent: '245, 158, 11', ready: true,
    description: 'Research coins, watch prices and keep a trading journal. Paper-trade first.' },
  { id: 'dropshipping', folder: 'dropshipping', label: '📦 Dropshipping', accent: '249, 115, 22', ready: true,
    description: 'Find products and suppliers, list them in a store and track orders.' },
  { id: 'print_on_demand', folder: 'print-on-demand', label: '👕 Print on Demand', accent: '236, 72, 153', ready: true,
    description: 'Design shirts, mugs and posters and sell them without holding stock.' },
  { id: 'tutoring_coaching', folder: 'tutoring-coaching', label: '🧑‍🏫 Tutoring & Coaching', accent: '99, 102, 241', ready: true,
    description: 'Find students, plan lessons and keep a schedule. Earns per session.' },
  { id: 'web_agency', folder: 'web-agency', label: '💻 Web Development Agency', accent: '56, 189, 248', ready: true,
    description: 'Win web projects, build and deploy them and invoice clients.' },
  { id: 'virtual_assistant', folder: 'virtual-assistant', label: '🗂️ Virtual Assistant', accent: '20, 184, 166', ready: true,
    description: 'Do admin, email and scheduling work for clients remotely.' },
  { id: 'bug_bounty', folder: 'bug-bounty', label: '🛡️ Bug Bounty', accent: '239, 68, 68', ready: true,
    description: 'Find and report security bugs in programs that allow it, and track rewards. Test only what a program permits.' },
  { id: 'podcast', folder: 'podcast', label: '🎙️ Podcast', accent: '168, 85, 247', ready: true,
    description: 'Plan episodes, record, publish and find sponsors.' },
  { id: 'domain_flipping', folder: 'domain-flipping', label: '🌐 Domain Flipping', accent: '14, 165, 233', ready: true,
    description: 'Research, buy and resell web domain names.' },
  { id: 'exam_prep', folder: 'exam-prep', label: '🎯 Exam Preparation', accent: '59, 130, 246', ready: true,
    description: 'Study plan, notes, practice tests and progress for an exam.' },
  { id: 'language_learning', folder: 'language-learning', label: '🗣️ Language Learning', accent: '217, 70, 239', ready: true,
    description: 'Daily practice, vocabulary and speaking for a new language.' },
  { id: 'coding_skills', folder: 'coding-skills', label: '👨‍💻 Learn to Code', accent: '16, 185, 129', ready: true,
    description: 'Courses, projects and practice problems to learn programming.' },
  { id: 'research_study', folder: 'research-study', label: '🔬 Research & Study', accent: '100, 116, 139', ready: true,
    description: 'Read papers, keep notes and write up what you learn.' },
  { id: 'personal_study_goal', folder: 'personal-study-goal', label: '📚 Personal Study Goal', accent: '59, 130, 246', ready: true,
    description: 'Dedicated study goal workspace for Merchant Navy prep, DSA/LLD, daily practice & notes.' }
]
