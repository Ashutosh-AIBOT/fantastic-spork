import type { NaukriPerson } from '../../../../../../shared/ipc-contract'
import { resumeFromFile } from '../../../shared-jobportal'

export interface ResumeText { file: string; text: string }

const HEADINGS = /^(summary|technical skills|skills|experience|projects|education|extracurricular|certifications?|achievements?)$/i
const lines = (t: string): string[] => t.split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean)

/** The lines under one heading, up to the next heading. */
function section(all: string[], names: RegExp): string[] {
  const at = all.findIndex((l) => names.test(l))
  if (at < 0) return []
  const rest = all.slice(at + 1)
  const end = rest.findIndex((l) => HEADINGS.test(l))
  return end < 0 ? rest : rest.slice(0, end)
}

/** "Languages: Python, SQL" and "Data Stack: Pandas, NumPy" lines into single skills. */
function skillsOf(block: string[]): string[] {
  const out: string[] = []
  for (const l of block) for (const s of (l.includes(':') ? l.slice(l.indexOf(':') + 1) : l).split(/[,;·|]/)) { const v = s.replace(/\([^)]*\)/g, '').trim(); if (v && v.length <= 32 && !/^\d+$/.test(v)) out.push(v) }
  return out
}

/**
 * The person's profile from their resume texts. Pure: the text comes from outside. The first resume gives the name and contact; skills are joined from all of
 * them. Nothing is guessed: what a resume does not say stays empty. Saved answers are carried over from `keep`.
 */
export function buildPerson(texts: readonly ResumeText[], experienceYears: number, keep: Pick<NaukriPerson, 'answers'>, now: string): NaukriPerson {
  const first = lines(texts[0]?.text ?? '')
  const name = first[0] && first[0].length <= 40 && !/\d|@/.test(first[0]) ? first[0] : ''
  const all = texts.map((t) => t.text).join('\n')
  const skills = [...new Set(texts.flatMap((t) => skillsOf(section(lines(t.text), /^(technical skills|skills)$/i))))].slice(0, 80)
  return {
    name, headline: name ? first[1] ?? '' : '', email: /[\w.+-]+@[\w-]+\.[\w.]+/.exec(all)?.[0] ?? '', phone: /\+?\d[\d\s-]{8,}\d/.exec(all)?.[0].replace(/\s+/g, ' ') ?? '',
    summary: section(first, /^summary$/i).join(' ').slice(0, 900), skills, education: section(first, /^education$/i).slice(0, 4), experienceYears,
    resumes: texts.map((t) => resumeFromFile(t.file)).filter((r): r is NonNullable<typeof r> => r !== null).map((r) => ({ file: r.file, role: r.role })),
    answers: keep.answers, updatedAt: now
  }
}
