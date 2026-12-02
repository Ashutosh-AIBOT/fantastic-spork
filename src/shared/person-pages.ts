import { MAX_PROFILES } from './person-home'

export type FieldKind = 'text' | 'long' | 'number' | 'select'
export interface FieldDef { label: string; kind?: FieldKind; options?: readonly string[] }
export interface SectionDef { title: string; fields: FieldDef[] }
export type PageType = 'dashboard' | 'fields' | 'my-goals' | 'way' | 'more' | 'targets' | 'tries' | 'checkin'
export interface PageDef { id: string; group: string; title: string; icon: string; blurb: string; type: PageType; sections: SectionDef[]; /** Repeated blocks, like the 7 profiles. */ slots?: { title: string; count: number; fields: FieldDef[] } }

export const WAY_STATUS = ['Not started', 'Thinking', 'Trying', 'Earning', 'Paused', 'Stopped'] as const
const slug = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
/** The key an answer is saved under: `<page>.<field>`, or `<page>.<n>.<field>` inside a repeated block. */
export const keyOf = (page: string, label: string, slot?: number): string => (slot ? `${page}.${slot}.${slug(label)}` : `${page}.${slug(label)}`)

const t = (...labels: string[]): FieldDef[] => labels.map((label) => ({ label }))
const long = (...labels: string[]): FieldDef[] => labels.map((label) => ({ label, kind: 'long' as const }))
const wayTop: SectionDef = { title: 'This way', fields: [{ label: 'Status', kind: 'select', options: WAY_STATUS }, { label: 'Monthly income', kind: 'number' }, { label: 'Hours per week', kind: 'number' }, ...t('Started'), ...long('Why this way, and the plan')] }
const way = (id: string, title: string, icon: string, blurb: string, sections: SectionDef[] = [], slots?: PageDef['slots']): PageDef => ({ id, group: 'Individual Profile cards', title, icon, blurb, type: 'way', sections: [wayTop, ...sections], slots })

/** Every ways to earn that have no page of their own: each is a row with a status, an income and a note. */
export const MORE_WAYS = ['Gaming (streams, tournaments)', 'Software and app development', 'Game development', 'E-commerce and dropshipping', 'Affiliate marketing', 'Digital products and courses', 'Teaching and tutoring', 'Investing and dividends', 'Real estate and rentals', 'Writing and blogging', 'Photography and video editing', 'Music and art', 'Consulting and agency'] as const

export const PAGES: readonly PageDef[] = [
  { id: 'dashboard', group: 'Start', title: 'Dashboard', icon: '🧭', blurb: 'The important things in short.', type: 'dashboard', sections: [] },
  { id: 'about', group: 'Start', title: 'About me', icon: '🪪', blurb: 'Who I am, my story and what I can do.', type: 'fields', sections: [
    { title: 'Identity', fields: t('Name', 'Year of birth', 'Gender', 'Languages', 'City', 'Country', 'Time zone', 'Home currency') },
    { title: 'Right now', fields: [...t('Current role', 'One-line status', 'This month’s focus'), { label: 'Free hours per day', kind: 'number' }] },
    { title: 'Story', fields: long('Turning points (year, what happened, why it mattered)', 'Why I do what I do') },
    { title: 'Skills', fields: long('Strengths', 'Weak points', 'Tools I use') },
    { title: 'About this page', fields: [...t('Real or fictional', 'Allowed activities'), ...long('Numbers that are estimates')] }
  ] },
  { id: 'my-goals', group: 'Start', title: 'MyGoals', icon: '🎯', blurb: 'Year → 12 Months → Weeks → Day-by-day execution plan, version history, and daily results.', type: 'my-goals', sections: [] },
  { id: 'home', group: 'Life', title: 'Home', icon: '🏡', blurb: 'The place I live and work from.', type: 'fields', sections: [{ title: 'Where I live', fields: t('Housing', 'Rent or own', 'Internet quality', 'Power cuts', 'Workspace', 'Equipment') }, { title: 'People and health', fields: long('Family situation', 'Health and energy') }] },
  { id: 'school', group: 'Life', title: 'School', icon: '🏫', blurb: 'My school years.', type: 'fields', sections: [{ title: 'School', fields: [...t('School name', 'City', 'Years', 'Board or stream', 'Marks or grade', 'Best subject'), ...long('What I learned', 'What went wrong')] }] },
  { id: 'college', group: 'Life', title: 'College', icon: '🎓', blurb: 'College or university.', type: 'fields', sections: [{ title: 'College', fields: [{ label: 'Status', kind: 'select', options: ['Not started', 'Studying', 'Finished', 'Left'] }, ...t('Institute', 'Course', 'Years', 'Fees or loan'), ...long('What I learned', 'What went wrong')] }] },
  way('company', 'Company worker', '🏢', 'A job: employer, pay and how safe it is.', [{ title: 'The job', fields: [...t('Employer', 'Role', 'Since'), { label: 'Monthly salary', kind: 'number' }, ...t('Stability', 'Would I leave, and when')] }]),
  way('content', 'Content creation', '🎬', `Channels and the work behind them, up to ${MAX_PROFILES} profiles.`, [{ title: 'Content', fields: [...t('Main niche', 'Languages of content'), ...long('Content plan')] }], { title: 'Profile', count: MAX_PROFILES, fields: [...t('Platform', 'Handle', 'Niche', 'Audience size', 'Posting rhythm', 'Monetisation'), { label: 'Verified', kind: 'select', options: ['No', 'Yes'] }] }),
  way('social', 'Social media', '📱', 'Instagram, Facebook and other places where an audience grows.', [{ title: 'Where I am', fields: long('Instagram', 'Facebook', 'X (Twitter)', 'LinkedIn', 'Telegram or WhatsApp', 'Reddit and others') }]),
  way('trader', 'Trader', '📈', 'Markets: what, with how much and by which rules.', [{ title: 'Trading', fields: [...t('Markets', 'Broker or exchange'), { label: 'Capital', kind: 'number' }, ...long('Strategy and rules', 'Maximum loss I accept')] }]),
  way('freelancer', 'Freelancer', '💻', 'Client work: skill, places, rate and clients.', [{ title: 'Freelancing', fields: [...t('Main skill', 'Platforms', 'Rate'), { label: 'Active clients', kind: 'number' }, ...long('Best past project')] }]),
  way('business', 'Business', '🏗️', 'Creating a business: idea, stage, money and customers.', [{ title: 'The business', fields: [...t('Name', 'Idea', 'Stage'), { label: 'Money put in', kind: 'number' }, { label: 'Customers', kind: 'number' }, ...long('Product or service')] }]),
  { id: 'more', group: 'Individual Profile cards', title: 'More ways', icon: '✨', blurb: 'Every other way to make money: set a status for each.', type: 'more', sections: [] },
  { id: 'money', group: 'Money', title: 'Money and risks', icon: '💰', blurb: 'What goes out, what is saved, the rules of my country and what can stop me.', type: 'fields', sections: [
    { title: 'Money map', fields: [{ label: 'Monthly expenses', kind: 'number' }, { label: 'Savings', kind: 'number' }, { label: 'Runway (months)', kind: 'number' }, ...t('Debts')] },
    { title: 'Money rules of my country', fields: long('How I get paid', 'Tax or legal form', 'Platform payout limits') },
    { title: 'Risks', fields: long('Dependence on one platform', 'Seasonality', 'Legal limits', 'Health limits') }
  ] },
  { id: 'targets', group: 'Journey', title: 'Targets and wishes', icon: '🎯', blurb: 'The five stages to Top 1, my targets and my wishes.', type: 'targets', sections: [] },
  { id: 'tries', group: 'Journey', title: 'Tries and failures', icon: '🧪', blurb: 'What I tried, what worked, what failed and what I learned.', type: 'tries', sections: [] },
  { id: 'checkin', group: 'Journey', title: 'Daily check-in', icon: '🗓️', blurb: 'How today went. The history helps an AI agent understand my situation.', type: 'checkin', sections: [] }
]
export const pageOf = (id: string): PageDef | undefined => PAGES.find((p) => p.id === id)
export const WAYS: readonly PageDef[] = PAGES.filter((p) => p.type === 'way')
