import type { NaukriSettings } from '../../../../../../shared/ipc-contract'
import type { JobPageReport } from './page'

export interface GuardInput {
  settings: Pick<NaukriSettings, 'applyEnabled' | 'dailyApplyCap' | 'maxPerHour'>
  /** Applications already sent today and in the last hour (from the apply log). */
  today: number; lastHour: number
  alreadyApplied: boolean
  page: JobPageReport
}

/** May the app press Apply now? Every rule that says no is named in plain words. Pure. */
export function canApply(g: GuardInput): { ok: true } | { ok: false; reason: string } {
  if (!g.settings.applyEnabled) return { ok: false, reason: 'Applying is off. Turn it on in Naukri Control → Permissions.' }
  if (g.alreadyApplied) return { ok: false, reason: 'You already applied to this job.' }
  if (g.page.state !== 'ready') return { ok: false, reason: g.page.detail }
  if (g.today >= g.settings.dailyApplyCap) return { ok: false, reason: `The daily limit of ${g.settings.dailyApplyCap} is reached.` }
  if (g.lastHour >= g.settings.maxPerHour) return { ok: false, reason: `The hourly limit of ${g.settings.maxPerHour} is reached. Try again later.` }
  return { ok: true }
}
