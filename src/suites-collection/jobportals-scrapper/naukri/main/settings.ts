import type { NaukriSettings } from '../../../../shared/ipc-contract'

export const DEFAULT_SEARCHES = ['python-developer', 'data-scientist', 'machine-learning-engineer', 'generative-ai-engineer', 'ai-engineer', 'data-analyst']

export const DEFAULT_SETTINGS: NaukriSettings = { enabled: true, everyMinutes: 60, searches: DEFAULT_SEARCHES, pagesPerSearch: 2, keep: 200, minFit: 30, applyEnabled: false, dailyApplyCap: 15, maxPerHour: 5 }

/** Naukri's newest-first search page for one search word; `years` is the person's experience (0 = fresher). */
export const pageUrl = (slug: string, page: number, years: number): string => `https://www.naukri.com/${slug}-jobs${page > 1 ? `-${page}` : ''}?jobAge=1&sort=f&experience=${years}`

/** Clean a settings patch: numbers kept in a sensible range, search words reduced to safe slugs. Anything else is ignored. */
export function cleanSettings(patch: Partial<NaukriSettings>, base: NaukriSettings): NaukriSettings {
  const num = (v: unknown, lo: number, hi: number, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d)
  const slugs = Array.isArray(patch.searches) ? patch.searches.map((s) => String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')).filter(Boolean).slice(0, 12) : base.searches
  return {
    enabled: typeof patch.enabled === 'boolean' ? patch.enabled : base.enabled,
    everyMinutes: num(patch.everyMinutes ?? base.everyMinutes, 30, 1440, base.everyMinutes),
    searches: slugs.length ? slugs : base.searches,
    pagesPerSearch: num(patch.pagesPerSearch ?? base.pagesPerSearch, 1, 4, base.pagesPerSearch),
    keep: num(patch.keep ?? base.keep, 20, 1000, base.keep),
    minFit: num(patch.minFit ?? base.minFit, 0, 90, base.minFit),
    applyEnabled: typeof patch.applyEnabled === 'boolean' ? patch.applyEnabled : base.applyEnabled,
    dailyApplyCap: num(patch.dailyApplyCap ?? base.dailyApplyCap, 1, 50, base.dailyApplyCap),
    maxPerHour: num(patch.maxPerHour ?? base.maxPerHour, 1, 10, base.maxPerHour)
  }
}
