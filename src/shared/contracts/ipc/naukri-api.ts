export type NaukriResult<T> = { ok: true; value: T } | { ok: false; error: string }

/** One saved Naukri job as the screens show it, with its match score for the person's profile. */
export interface NaukriJobView {
  key: string; title: string; company: string; location: string; remote: boolean
  experience: string | null; skills: string[]; url: string; postedText: string | null; salaryText: string | null; snippet: string
  /** When this app first / last saw the job in a run (ISO). */
  firstSeen: string; lastSeen: string
  score: number; reasons: string[]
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

export interface NaukriState {
  settings: NaukriSettings; jobs: NaukriJobView[]; runs: NaukriRunLog[]
  running: boolean; progress: NaukriProgress | null; nextRunAt: string | null; profileReady: boolean
}

/** window.api.naukri: the Naukri suite's data and actions. Validation happens in main. */
export interface NaukriApi {
  state: () => Promise<NaukriResult<NaukriState>>
  run: () => Promise<NaukriResult<NaukriRunLog | null>>
  saveSettings: (patch: Partial<NaukriSettings>) => Promise<NaukriResult<NaukriSettings>>
  /** Called whenever the service changes (a run starts, moves on or ends; settings saved). Returns the unsubscribe. */
  onChanged: (cb: () => void) => () => void
}
