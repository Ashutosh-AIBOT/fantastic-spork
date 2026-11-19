import type { JobItem } from '../../../tester-website-scrapers/shared-website-scraper'

export type { JobItem }

/** What the person searches for. Every portal turns this into its own search address. */
export interface SearchQuery { keywords: string; location?: string; remote?: boolean; experienceYears?: number; page?: number }

/** The person's own details used to fill an application. Nothing is invented: a missing value stays empty and blocks the field. */
export interface ApplicantProfile {
  fullName: string; email: string; phone: string; headline: string; location: string
  links: { linkedin?: string; github?: string; portfolio?: string }
  /** Short answers to common questions, keyed by a plain label such as "notice period". */
  answers: Record<string, string>
  resumeText?: string; resumeFileName?: string
}

/** A field found on an application form. */
export interface FormField { id: string; label: string; name: string; type: 'text' | 'email' | 'tel' | 'textarea' | 'select' | 'file' | 'checkbox' | 'radio'; required: boolean; options?: string[] }

/** How one kind of form field is filled: a label or name pattern and where its value comes from. */
export interface FillRule { match: RegExp; from: 'fullName' | 'email' | 'phone' | 'headline' | 'location' | 'linkedin' | 'github' | 'portfolio' | 'coverNote' | { answer: string } }

/** What the person sees before anything is typed: each field with its value, and what is missing. */
export interface FillPlan { fills: Array<{ fieldId: string; label: string; value: string; source: string }>; blockers: Array<{ fieldId: string; label: string; reason: string }> }

export type PortalIntent = 'search_jobs' | 'read_job' | 'apply_job'
export type PortalPermission = 'search-jobs' | 'read-jobs' | 'apply-jobs'

/** Everything that is different about one portal; the shared framework does the rest. */
export interface PortalConfig {
  id: string; name: string; host: string; homeUrl: string; loginUrl: string
  searchUrl: (q: SearchQuery) => string
  /** Text found only on a signed-in page (for example a profile link), used to read the login state. */
  signedInHint: RegExp
  /** Pages the portal shows instead of content when it suspects a bot. They stop a run; they are never bypassed. */
  challengeHints: RegExp[]
  fillRules: FillRule[]
  /** Safe default for the daily number of applications the person lets this portal prepare. */
  dailyApplyCap: number
}

/** A job saved in the merged index, with every portal that listed it. */
export interface IndexedJob extends JobItem { key: string; seenOn: string[]; firstSeen: string; lastSeen: string; missedRuns: number; closed: boolean }
