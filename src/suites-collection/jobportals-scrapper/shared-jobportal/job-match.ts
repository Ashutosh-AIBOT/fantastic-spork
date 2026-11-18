import type { JobItem } from './types'

/** What the person wants: words for the title or skills, skills they have, how many years they have, and cities they accept. */
export interface MatchProfile { wanted: string[]; skills: string[]; experienceYears: number; locations: string[]; remoteOk: boolean }
export interface MatchResult { score: number; reasons: string[] }

const has = (hay: string, words: readonly string[]): string[] => words.filter((w) => w && hay.includes(w.toLowerCase()))

/** "2-6 Yrs" into [2, 6]; null when it says nothing usable. */
export function experienceRange(text: string | undefined): [number, number] | null {
  const m = /(\d+)\s*-\s*(\d+)/.exec(text ?? '')
  if (m) return [Number(m[1]), Number(m[2])]
  const one = /(\d+)\s*\+?\s*y/i.exec(text ?? '')
  return one ? [Number(one[1]), Number(one[1])] : null
}

/**
 * Score a job 0-100 with the reasons, from what the job says. Title words 40, skills 30, experience 15 (minus 30 when it wants clearly more years), place 10, freshness 5.
 * Nothing is guessed: a part the job does not say scores 0 and is not listed as a reason.
 */
export function scoreJob(job: JobItem, p: MatchProfile): MatchResult {
  const reasons: string[] = []
  let score = 0
  const title = has(job.title.toLowerCase(), p.wanted)
  if (title.length) { score += 40; reasons.push(`Title has ${title.join(', ')}`) }
  const skills = has((job.skills ?? []).join(' ').toLowerCase(), p.skills)
  if (skills.length) { score += Math.min(30, 10 * skills.length); reasons.push(`${skills.length} of your skills: ${skills.slice(0, 4).join(', ')}`) }
  const range = experienceRange(job.experience)
  if (range && p.experienceYears >= range[0] - 1 && p.experienceYears <= range[1]) { score += 15; reasons.push(`Experience ${job.experience} fits`) }
  else if (range && range[0] > p.experienceYears + 1) { score -= 30; reasons.push(`Wants ${range[0]}+ years`) }
  const place = (job.remote && p.remoteOk) || has(job.location.toLowerCase(), p.locations).length > 0
  if (place) { score += 10; reasons.push(job.remote ? 'Remote' : `In ${job.location}`) }
  if (job.postedText?.toLowerCase() === 'just now') { score += 5; reasons.push('Posted just now') }
  return { score: Math.max(0, Math.min(100, score)), reasons }
}

/** Jobs best first, dropping those below the lowest score. */
export function rankJobs(jobs: readonly JobItem[], p: MatchProfile, min = 30): Array<JobItem & MatchResult> {
  return jobs.map((j) => ({ ...j, ...scoreJob(j, p) })).filter((j) => j.score >= min).sort((a, b) => b.score - a.score)
}
