/**
 * Levels of a job, read from its title (nothing is stored; the same title gives the same level everywhere):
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
/** The level of a job title; a title with no seniority word is mid level (3). */
export function jobLevel(title: string): JobLevel {
  for (const [level, re] of TEST) if (re.test(title)) return level
  return 3
}
/** The level a profile name asks for ("Level 2 – Junior ..." gives 2), or null for "All levels". */
export const levelOfName = (name: string): JobLevel | null => { const m = /^Level (\d)\b/.exec(name.trim()); return m && Number(m[1]) >= 1 && Number(m[1]) <= 6 ? (Number(m[1]) as JobLevel) : null }
