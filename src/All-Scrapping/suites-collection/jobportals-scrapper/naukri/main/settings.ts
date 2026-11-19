import type { NaukriSettings } from '../../../../../shared/ipc-contract'

export const DEFAULT_SEARCHES = ['python-developer', 'data-scientist', 'machine-learning-engineer', 'generative-ai-engineer', 'ai-engineer', 'data-analyst']

export const DEFAULT_SETTINGS: NaukriSettings = { enabled: true, everyMinutes: 60, searches: DEFAULT_SEARCHES, pagesPerSearch: 2, keep: 200, minFit: 30, applyEnabled: false, dailyApplyCap: 15, maxPerHour: 5, autoApply: false, picksPerRound: 5, roundEveryMinutes: 60, gapMinMinutes: 6, gapMaxMinutes: 9, aiAnswers: false, minApplyFit: 60, skipCompanies: [], skipWords: [], quietEnabled: false, quietFrom: 23, quietTo: 7 }

/** Naukri's newest-first search page for one search word; `years` is the person's experience (0 = fresher). */
export const pageUrl = (slug: string, page: number, years: number): string => `https://www.naukri.com/${slug}-jobs${page > 1 ? `-${page}` : ''}?jobAge=1&sort=f&experience=${years}`

/** Clean a settings patch: numbers kept in a sensible range, search words reduced to safe slugs. Anything else is ignored. */
export function cleanSettings(patch: Partial<NaukriSettings>, base: NaukriSettings): NaukriSettings {
  const num = (v: unknown, lo: number, hi: number, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d)
  const slugs = Array.isArray(patch.searches) ? patch.searches.map((s) => String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')).filter(Boolean).slice(0, 12) : base.searches
  const words = (v: unknown, d: string[]): string[] => (Array.isArray(v) ? [...new Set(v.map((x) => String(x).toLowerCase().trim()).filter(Boolean))].slice(0, 40) : d)
  const gapMin = num(patch.gapMinMinutes ?? base.gapMinMinutes, 1, 60, base.gapMinMinutes)
  return {
    enabled: typeof patch.enabled === 'boolean' ? patch.enabled : base.enabled,
    everyMinutes: num(patch.everyMinutes ?? base.everyMinutes, 30, 1440, base.everyMinutes),
    searches: slugs.length ? slugs : base.searches,
    pagesPerSearch: num(patch.pagesPerSearch ?? base.pagesPerSearch, 1, 4, base.pagesPerSearch),
    keep: num(patch.keep ?? base.keep, 20, 1000, base.keep),
    minFit: num(patch.minFit ?? base.minFit, 0, 90, base.minFit),
    applyEnabled: typeof patch.applyEnabled === 'boolean' ? patch.applyEnabled : base.applyEnabled,
    dailyApplyCap: num(patch.dailyApplyCap ?? base.dailyApplyCap, 1, 50, base.dailyApplyCap),
    maxPerHour: num(patch.maxPerHour ?? base.maxPerHour, 1, 10, base.maxPerHour),
    autoApply: typeof patch.autoApply === 'boolean' ? patch.autoApply : base.autoApply,
    picksPerRound: num(patch.picksPerRound ?? base.picksPerRound, 1, 10, base.picksPerRound),
    roundEveryMinutes: num(patch.roundEveryMinutes ?? base.roundEveryMinutes, 30, 1440, base.roundEveryMinutes),
    gapMinMinutes: gapMin, gapMaxMinutes: Math.max(gapMin, num(patch.gapMaxMinutes ?? base.gapMaxMinutes, 1, 90, base.gapMaxMinutes)),
    aiAnswers: typeof patch.aiAnswers === 'boolean' ? patch.aiAnswers : base.aiAnswers,
    minApplyFit: num(patch.minApplyFit ?? base.minApplyFit, 0, 100, base.minApplyFit),
    skipCompanies: words(patch.skipCompanies, base.skipCompanies), skipWords: words(patch.skipWords, base.skipWords),
    quietEnabled: typeof patch.quietEnabled === 'boolean' ? patch.quietEnabled : base.quietEnabled,
    quietFrom: num(patch.quietFrom ?? base.quietFrom, 0, 23, base.quietFrom), quietTo: num(patch.quietTo ?? base.quietTo, 0, 23, base.quietTo)
  }
}
