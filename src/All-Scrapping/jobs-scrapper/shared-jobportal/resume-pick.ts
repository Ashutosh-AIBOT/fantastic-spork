import type { JobItem } from './types'

/** One resume file the person keeps, with the roles it is written for. */
export interface ResumeEntry { file: string; role: string; keywords: string[] }

/** Roles a resume file name can stand for. The first matching row wins. */
const ROLES: Array<[RegExp, string, string[]]> = [
  [/annotation/i, 'Data Annotation', ['annotation', 'labeling', 'labelling', 'training data', 'data quality', 'nlp', 'computer vision']],
  [/(^|[^a-z])(ste|sdet|qa|test)/i, 'SDET / QA', ['sdet', 'qa', 'tester', 'testing', 'test engineer', 'automation tester', 'quality assurance', 'selenium']],
  [/gen/i, 'GenAI / LLM', ['genai', 'generative ai', 'llm', 'rag', 'langchain', 'prompt', 'nlp', 'ai engineer', 'agent']],
  [/(^|[^a-z])(ds|datascience|data_science)/i, 'Data Scientist', ['data scientist', 'data science', 'machine learning', 'ml engineer', 'analytics', 'predictive', 'data analyst', 'python']],
  [/software/i, 'Software Engineer', ['software engineer', 'software developer', 'backend', 'python developer', 'full stack', 'developer', 'sde']]
]

/** A resume entry from a file name. Cover letters and unknown files are left out (null). */
export function resumeFromFile(file: string): ResumeEntry | null {
  if (/cover/i.test(file) || !/\.(pdf|docx?)$/i.test(file)) return null
  const hit = ROLES.find(([re]) => re.test(file.replace(/\.[a-z]+$/i, '')))
  return hit ? { file, role: hit[1], keywords: hit[2] } : null
}

/** The resume whose role words best fit the job (title counts most, skills a little). Null when nothing fits; the caller then asks the person. */
export function pickResume(job: Pick<JobItem, 'title' | 'skills'>, resumes: readonly ResumeEntry[]): ResumeEntry | null {
  const title = job.title.toLowerCase()
  const skills = (job.skills ?? []).join(' ').toLowerCase()
  let best: { r: ResumeEntry; score: number } | null = null
  for (const r of resumes) {
    const score = r.keywords.reduce((n, k) => n + (title.includes(k) ? 3 : 0) + (skills.includes(k) ? 1 : 0), 0)
    if (score > 0 && (!best || score > best.score)) best = { r, score }
  }
  return best?.r ?? null
}
