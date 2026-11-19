import type { NaukriJobView, NaukriPerson, NaukriState } from '../../../../../shared/ipc-contract'
import { experienceRange } from '../../shared-jobportal'

/** A job the person could apply to now: not applied, fits well, and does not ask for clearly more years than they have. */
export function applyCandidates(st: NaukriState, years: number, minScore = 60): NaukriJobView[] {
  return st.jobs.filter((j) => !j.appliedAt && j.score >= minScore && (experienceRange(j.experience ?? undefined)?.[0] ?? 0) <= years + 1).sort((a, b) => b.score - a.score)
}

const line = (j: NaukriJobView, i: number): string => `${i + 1}. ${j.title} at ${j.company || 'a company'} — fit ${j.score}, ${j.experience ?? 'experience not shown'}, ${j.location || 'location not shown'}, posted ${j.postedText ?? 'unknown'}`

export function statsAnswer(st: NaukriState): string {
  const s = st.stats
  return `Today the scraper found ${s.scrapedToday} new job${s.scrapedToday === 1 ? '' : 's'} (${s.scrapedTotal} in total). You applied to ${s.appliedToday} today and ${s.appliedTotal} in total. ${st.jobs.length} saved jobs fit your profile${st.settings.enabled ? `; the schedule runs every ${st.settings.everyMinutes} minutes` : '; the schedule is off'}.`
}

/** What to apply to: the best fits for the person's years of experience, and how many to do today under the daily cap. */
export function applyAnswer(st: NaukriState, years: number, count: number): string {
  const all = applyCandidates(st, years)
  if (all.length === 0) return `No saved job fits well enough for ${years} year${years === 1 ? '' : 's'} of experience yet. Run a search, or lower "Save jobs that fit" in Searches.`
  const room = Math.max(0, st.settings.dailyApplyCap - st.stats.appliedToday)
  const today = Math.min(all.length, room)
  return `With ${years} year${years === 1 ? '' : 's'} of experience, ${all.length} saved jobs are good to apply to. I would apply to ${today} today (your daily cap is ${st.settings.dailyApplyCap}, ${st.stats.appliedToday} used). The best ${Math.min(count, all.length)}:\n${all.slice(0, count).map(line).join('\n')}\nSay "details 1" to read one, or open it from Naukri Jobs and apply yourself; then press "Mark applied" so I can count it.`
}

export function detailAnswer(st: NaukriState, n: number): string {
  const j = [...st.jobs].sort((a, b) => b.score - a.score)[n - 1]
  if (!j) return `I have no job number ${n}. Ask "best jobs to apply" first, then "details 1".`
  return `${j.title} at ${j.company}\nFit ${j.score}: ${j.reasons.join('; ') || 'no match reasons'}\nExperience ${j.experience ?? 'not shown'}, ${j.location || 'location not shown'}, posted ${j.postedText ?? 'unknown'}\nSkills: ${j.skills.join(', ') || 'not listed'}\n${j.snippet}\n${j.url}`
}

export const HELP = 'I can tell you today\'s numbers ("how many jobs today"), what to apply to ("best jobs to apply", "top 10"), read a job ("details 2"), search now ("run now"), and change the schedule ("run every 2 hours", "turn schedule off"). Applying is always done by you; tell me when you did and I will count it.'

/** Who the person is, as the agent knows it from the resumes, and which answers are saved. */
export function aboutAnswer(p: NaukriPerson): string {
  if (!p.name && p.skills.length === 0) return 'I have not read your resumes yet. Open Naukri Control → Profile and press "Read my resumes".'
  const roles = [...new Set(p.resumes.map((r) => r.role))]
  const answers = Object.entries(p.answers)
  return `${p.name || 'You'}${p.headline ? ` — ${p.headline}` : ''}\nExperience: ${p.experienceYears} year${p.experienceYears === 1 ? '' : 's'}${p.education[0] ? `\nEducation: ${p.education.slice(0, 2).join('; ')}` : ''}\n${p.summary ? `Summary: ${p.summary}\n` : ''}Skills: ${p.skills.slice(0, 25).join(', ') || 'none found'}\nResumes (${p.resumes.length}) for: ${roles.join(', ') || 'none'}\nSaved answers: ${answers.length ? answers.map(([k, v]) => `${k} = ${v}`).join('; ') : 'none yet. Tell me, for example "my notice period is immediate".'}`
}
