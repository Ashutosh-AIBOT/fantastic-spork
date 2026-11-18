export type NaukriResult<T> = { ok: true; value: T } | { ok: false; error: string }

/** One saved Naukri job as the screens show it, with its match score for the person's profile. */
export interface NaukriJobView {
  key: string; title: string; company: string; location: string; remote: boolean
  experience: string | null; skills: string[]; url: string; postedText: string | null; salaryText: string | null; snippet: string
  /** When this app first / last saw the job in a run (ISO). */
  firstSeen: string; lastSeen: string
  score: number; reasons: string[]
  /** The person applied (marked by them or by an approved apply). */
  appliedAt: string | null
}

/** What the person can change on the Naukri control page. */
export interface NaukriSettings {
  /** Run on a schedule. Off until the person turns it on. */
  enabled: boolean; everyMinutes: number
  /** Naukri search words, such as "python-developer". */
  searches: string[]; pagesPerSearch: number
  /** How many saved jobs to keep, newest first. */
  keep: number
  /** Lowest fit score (0-100) a job needs to be saved. Jobs that do not fit the person's profile are dropped. */
  minFit: number
  /** Applying through the app. Off until the person turns it on; always one job at a time with their approval. */
  applyEnabled: boolean; dailyApplyCap: number
  /** Most applications in one hour. */
  maxPerHour: number
  /** Auto mode: every round the app picks the best jobs and applies one by one with a random gap. Off until the person turns it on. */
  autoApply: boolean
  /** How many jobs one round picks, and how often a round starts (minutes). */
  picksPerRound: number; roundEveryMinutes: number
  /** The random gap between two applications (minutes). */
  gapMinMinutes: number; gapMaxMinutes: number
  /** Auto mode may use answers written by the person's AI (from the resume). Off: auto mode only uses saved answers and profile facts, and skips a job that asks anything else. */
  aiAnswers: boolean
  /** Lowest fit a job needs to be applied to. */
  minApplyFit: number
  /** Never apply to these companies, or to jobs whose title has these words. */
  skipCompanies: string[]; skipWords: string[]
  /** No applying between these hours (0-23) when quiet hours are on. */
  quietEnabled: boolean; quietFrom: number; quietTo: number
}

/** One run of the scraper, for the log. */
export interface NaukriRunLog {
  at: string; trigger: 'manual' | 'schedule'; durationMs: number
  searches: string[]; scanned: number; fresh: number
  /** Set when Naukri showed a check and the run stopped. */
  blocked: string | null
  newTitles: string[]
}

/** How far a run in progress has got: the page being read out of all pages. */
export interface NaukriProgress { done: number; total: number; label: string }

/** The numbers of the dashboard: what the scraper found and what the person applied to. */
export interface NaukriStats { scrapedToday: number; scrapedTotal: number; appliedToday: number; appliedTotal: number }

/** Who the person is, read from their resumes, plus the answers they saved for questions portals ask. Stays on this computer. */
export interface NaukriPerson {
  name: string; email: string; phone: string; headline: string; summary: string
  skills: string[]; education: string[]; experienceYears: number
  resumes: Array<{ file: string; role: string }>
  /** Saved answers by plain label, for example "notice period": "Immediate". */
  answers: Record<string, string>
  updatedAt: string | null
}

/** One apply attempt, for the apply log. `state` is what Naukri showed or what stopped it. */
export interface NaukriApplyEntry { at: string; key: string; title: string; company: string; state: string; detail: string }

/** What the apply window found on a job page before anything is pressed. */
export interface NaukriApplyOpened { title: string; company: string; state: string; detail: string }
/** The result of pressing Apply: refused (with the reason) or what Naukri showed. */
export type NaukriApplyPressed = { ok: false; reason: string } | { ok: true; state: string; detail: string; questions: Array<{ label: string; type: string; options: string[] }> }

/** One drafted answer for a Naukri question, with where it came from. */
export interface NaukriDraft { label: string; type: string; options: string[]; value: string | null; source: 'saved' | 'profile' | 'ai' | 'missing' }
/** Where auto mode is: the jobs waiting, when the next application is due, and why it stopped (if it did). */
export interface NaukriAutoStatus { queue: string[]; nextAt: string | null; lastRoundAt: string | null; stopped: string | null }

export interface NaukriAgentTurn { role: 'user' | 'agent'; text: string }

export interface NaukriState {
  settings: NaukriSettings; jobs: NaukriJobView[]; runs: NaukriRunLog[]
  stats: NaukriStats; applyLog: NaukriApplyEntry[]; running: boolean; progress: NaukriProgress | null; nextRunAt: string | null; profileReady: boolean
}

/** window.api.naukri: the Naukri suite's data and actions. Validation happens in main. */
export interface NaukriApi {
  state: () => Promise<NaukriResult<NaukriState>>
  run: () => Promise<NaukriResult<NaukriRunLog | null>>
  saveSettings: (patch: Partial<NaukriSettings>) => Promise<NaukriResult<NaukriSettings>>
  /** The person profile built from the resumes, with the saved answers. */
  person: () => Promise<NaukriResult<NaukriPerson>>
  /** Read the resumes again and rebuild the profile (saved answers are kept). */
  refreshPerson: () => Promise<NaukriResult<NaukriPerson>>
  /** Save (or with null, remove) one answer. */
  setAnswer: (label: string, value: string | null) => Promise<NaukriResult<NaukriPerson>>
  /** Open a saved job in the apply window (the person's signed-in Naukri session) and read what Naukri offers. Presses nothing. */
  applyOpen: (key: string) => Promise<NaukriResult<NaukriApplyOpened>>
  /** Press Apply on the open job, after every limit is checked. Only called after the person confirmed. */
  applyPress: (key: string) => Promise<NaukriResult<NaukriApplyPressed>>
  applyClose: () => Promise<NaukriResult<null>>
  /** Draft answers for the questions Naukri asked after Apply was pressed (saved answers, profile, then the person's AI). */
  applyDraft: (key: string) => Promise<NaukriResult<NaukriDraft[]>>
  /** Put answers into the open Naukri window (never submits). Returns how many fields were filled. */
  applyFill: (key: string, drafts: NaukriDraft[]) => Promise<NaukriResult<number>>
  autoStatus: () => Promise<NaukriResult<NaukriAutoStatus>>
  autoReset: () => Promise<NaukriResult<null>>
  /** The person applied to a job (or undoes it). */
  markApplied: (key: string, applied: boolean) => Promise<NaukriResult<null>>
  /** Ask the Naukri agent; it reads the saved jobs and answers, and can run a search or change the schedule. */
  agent: (message: string, history: NaukriAgentTurn[]) => Promise<NaukriResult<{ reply: string; usedAi: boolean }>>
  /** Called whenever the service changes (a run starts, moves on or ends; settings saved). Returns the unsubscribe. */
  onChanged: (cb: () => void) => () => void
}
