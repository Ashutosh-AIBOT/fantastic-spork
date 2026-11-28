/**
 * Levels of a job, read from its title first, then experience-year hints in its description/experience field:
 * 1 intern and fresher, 2 junior, 3 mid, 4 senior, 5 lead, staff and principal, 6 manager, director and executive.
 */
export type JobLevel = 1 | 2 | 3 | 4 | 5 | 6
export const JOB_LEVELS: ReadonlyArray<{ level: JobLevel; name: string; about: string }> = [
  { level: 1, name: 'Intern and Fresher', about: 'Internships, trainees, apprentices and new graduates.' },
  { level: 2, name: 'Junior', about: 'About 0 to 2 years: junior, associate and entry roles.' },
  { level: 3, name: 'Mid', about: 'About 2 to 5 years: the regular role with no seniority word.' },
  { level: 4, name: 'Senior', about: 'Senior roles, about 5 years and more.' },
  { level: 5, name: 'Lead and Staff', about: 'Lead, staff, principal, architect and distinguished roles.' },
  { level: 6, name: 'Manager and Director', about: 'Managers of people, directors, heads, vice presidents and executives.' }
]
const TEST: Array<[JobLevel, RegExp]> = [
  [6, /\b(director|vp|vice president|chief|head of|cto|ceo|cfo|coo|cio|ciso|general manager|managing director|engineering manager|manager,? engineering|manager of|people manager|president)\b/i],
  [5, /\b(staff|principal|distinguished|fellow|architect|lead|tech lead|team lead)\b/i],
  [1, /\b(intern|interns|internship|trainee|apprentice|apprenticeship|new grad|new graduate|graduate|fresher|campus|early career|early talent|co-?op|working student|werkstudent|student)\b/i],
  [4, /\b(senior|sr\.?|iii|iv|level (3|4|5))\b/i],
  [2, /\b(junior|jr\.?|associate|entry|entry-level|level (1|i))\b|\b(engineer|developer|analyst|scientist|designer) i\b/i]
]

function levelFromDetail(detail: string): JobLevel | null {
  if (/\b(fresher|new grad|internship|no experience|0\s*[-–to]+\s*1\s*(yr|year))\b/i.test(detail)) return 1
  if (/\b(0\s*[-–to]+\s*2|1\s*[-–to]+\s*2|1\+)\s*(yr|yrs|year|years)\b/i.test(detail)) return 2
  const m = /\b(\d{1,2})\s*(?:\+|[-–to]+\s*(\d{1,2}))?\s*(?:yr|yrs|year|years)\b/i.exec(detail)
  if (!m) return null
  const minY = Number(m[1])
  if (minY <= 0) return 1
  if (minY <= 2) return 2
  if (minY <= 4) return 3
  if (minY <= 7) return 4
  return 5
}

/** The level of a job title (with optional description/experience fallback); default is mid level (3). */
export function jobLevel(title: string, detail?: string): JobLevel {
  for (const [level, re] of TEST) if (re.test(title)) return level
  if (detail) {
    const inferred = levelFromDetail(detail)
    if (inferred !== null) return inferred
  }
  return 3
}
/** The level a profile name asks for ("Level 2 – Junior ..." gives 2), or null for "All levels". */
export const levelOfName = (name: string): JobLevel | null => { const m = /^Level (\d)\b/.exec(name.trim()); return m && Number(m[1]) >= 1 && Number(m[1]) <= 6 ? (Number(m[1]) as JobLevel) : null }
