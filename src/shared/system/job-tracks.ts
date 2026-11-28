import type { JobLevel } from './job-levels'
import { jobLevel } from './job-levels'

export type JobTrackId =
  | 'all'
  | 'target-roles'
  | 'ai-genai'
  | 'ml-ds'
  | 'rag-llm'
  | 'fullstack'
  | 'backend-python'
  | 'sde'
  | 'cloud-automation'
  | 'cybersecurity'

export interface JobTrackMeta {
  id: JobTrackId
  label: string
  icon: string
  priority: number
}

export const JOB_TRACKS: readonly JobTrackMeta[] = [
  { id: 'all', label: 'All Roles', icon: '📋', priority: 0 },
  { id: 'target-roles', label: 'Target Roles (106)', icon: '⭐', priority: 10 },
  { id: 'ai-genai', label: 'AI / GenAI', icon: '🤖', priority: 7 },
  { id: 'rag-llm', label: 'RAG / LLM Platform', icon: '🧩', priority: 6 },
  { id: 'ml-ds', label: 'ML / Data Science', icon: '🧠', priority: 6 },
  { id: 'fullstack', label: 'Full-Stack', icon: '🧱', priority: 5 },
  { id: 'backend-python', label: 'Backend / Python', icon: '⚙️', priority: 5 },
  { id: 'sde', label: 'SDE / General', icon: '💻', priority: 4 },
  { id: 'cloud-automation', label: 'Cloud / Automation', icon: '☁️', priority: 4 },
  { id: 'cybersecurity', label: 'Cybersecurity', icon: '🛡️', priority: 5 }
]

const RULES: Array<{ id: Exclude<JobTrackId, 'all' | 'target-roles'>; priority: number; titleRe: RegExp; ctxRe: RegExp }> = [
  {
    id: 'ai-genai',
    priority: 7,
    titleRe: /\b(generative ai|genai|gen ai|applied ai|ai engineer|ai developer|ai software engineer|llm engineer|llm developer|ai application|ai solutions|ai product|ai integration|ai automation|ai agent|agentic ai|multi-agent|conversational ai|intelligent automation|ai workflow|prompt engineer|rag engineer|retrieval engineer|nlp engineer)\b/i,
    ctxRe: /\b(llm|generative ai|genai|openai|anthropic|langchain|langgraph|agentic|prompt engineering|rag|retrieval[- ]augmented|multi-agent)\b/i
  },
  {
    id: 'rag-llm',
    priority: 6,
    titleRe: /\b(rag developer|rag application|llm application|llm integration|llm workflow|ai platform|ai infrastructure|ai systems engineer|ai orchestration|vector database|ai backend|enterprise ai|ai solutions developer)\b/i,
    ctxRe: /\b(vector database|pinecone|weaviate|qdrant|pgvector|milvus|chroma|embeddings|llm orchestration|ai platform)\b/i
  },
  {
    id: 'ml-ds',
    priority: 6,
    titleRe: /\b(machine learning|ml engineer|ai\/ml|deep learning|nlp\/ml|data scientist|research engineer.*(ai|ml)|ai research engineer)\b/i,
    ctxRe: /\b(pytorch|tensorflow|scikit-learn|hugging ?face|fine-tuning|transformers|computer vision|model training)\b/i
  },
  {
    id: 'fullstack',
    priority: 5,
    titleRe: /\b(full[- ]?stack|ai full[- ]?stack|react(\.js)? developer|next\.?js developer|javascript developer|typescript developer|product engineer|software product engineer|web application developer|application developer)\b/i,
    ctxRe: /\b(react|next\.?js|typescript|javascript|node\.?js|frontend|full[- ]?stack)\b/i
  },
  {
    id: 'backend-python',
    priority: 5,
    titleRe: /\b(python (backend )?(developer|engineer)|backend (developer|engineer)|software backend|api (developer|engineer)|fastapi|django|flask|node\.?js (backend )?developer|server[- ]side|integration engineer|microservices|cloud backend)\b/i,
    ctxRe: /\b(python|fastapi|django|flask|node\.?js|postgresql|rest api|graphql|microservices)\b/i
  },
  {
    id: 'sde',
    priority: 4,
    titleRe: /\b(software engineer|software developer|software development engineer|sde\b|sde[- ]?i\b|associate software|junior software|application software|product software)\b/i,
    ctxRe: /\b(software engineering|system design|algorithms|data structures|backend|full[- ]?stack)\b/i
  },
  {
    id: 'cloud-automation',
    priority: 4,
    titleRe: /\b(cloud (application|software|integration) (developer|engineer)|ai cloud engineer|aws developer|azure developer|deployment engineer|automation developer|workflow automation|backend automation)\b/i,
    ctxRe: /\b(aws|azure|gcp|docker|kubernetes|terraform|ci\/cd|github actions|n8n|workflow automation)\b/i
  },
  {
    id: 'cybersecurity',
    priority: 5,
    titleRe: /\b(cyber ?security|security engineer|appsec|infosec|soc analyst|penetration|pentest|red team|blue team|devsecops|vulnerability|iam engineer|ciso|threat|incident response)\b/i,
    ctxRe: /\b(owasp|siem|soc|pentest|zero trust|iam|cve|vulnerability|security audit)\b/i
  }
]

const TARGET_IDS = new Set<JobTrackId>(['ai-genai', 'rag-llm', 'ml-ds', 'fullstack', 'backend-python', 'sde', 'cloud-automation'])
const NOISE_RE = /\b(account executive|sales representative|recruiter|talent acquisition|hrbp|counsel|attorney|paralegal|payroll|bookkeeper|nurse|physician|warehouse|driver|cashier)\b/i

export interface TrackMatch {
  tracks: JobTrackId[]
  priority: number
  isTargetRole: boolean
  isNoise: boolean
}

/** Matches a job's title + description context + skills against the 106 target roles & Cybersecurity. */
export function matchJobTracks(job: { title: string; snippet?: string; skills?: readonly string[] }): TrackMatch {
  const title = job.title || ''
  const ctx = `${job.snippet ?? ''} ${(job.skills ?? []).join(' ')}`
  const tracks: JobTrackId[] = []
  let priority = 0

  for (const r of RULES) {
    const tHit = r.titleRe.test(title)
    const cHit = r.ctxRe.test(ctx)
    if (tHit || (cHit && /\b(engineer|developer|architect|scientist|sde|intern|analyst)\b/i.test(title))) {
      tracks.push(r.id)
      priority = Math.max(priority, r.priority + (tHit ? 2 : 0))
    }
  }

  return {
    tracks,
    priority,
    isTargetRole: tracks.some((t) => TARGET_IDS.has(t)),
    isNoise: NOISE_RE.test(title)
  }
}

/** True when a job is Intern/Fresher (Level 1) or Junior / 0-2 yrs (Level 2). */
export function isFresherOrJunior(job: { title: string; snippet?: string; experience?: string }): boolean {
  return jobLevel(job.title, `${job.experience ?? ''} ${job.snippet ?? ''}`) <= 2
}

/** Scores a job for "Best match" ordering (higher = better; strongly favors Fresher & Junior). */
export function jobQualityScore(
  job: { title: string; snippet?: string; skills?: readonly string[]; publishedAt?: string | null; fetchedAt?: string; salaryText?: string | null; remote?: boolean; tag?: string; experience?: string },
  opts: { level?: JobLevel | null; track?: JobTrackId; now?: number } = {}
): number {
  const m = matchJobTracks(job)
  let score = m.priority * 10
  if (m.isTargetRole) score += 25
  if (m.isNoise) score -= 50
  if (opts.track && opts.track !== 'all' && opts.track !== 'target-roles' && m.tracks.includes(opts.track)) score += 30

  const detail = `${job.experience ?? ''} ${job.snippet ?? ''}`
  const lv = jobLevel(job.title, detail)
  if (opts.level && lv === opts.level) score += 20
  if (lv === 1) score += 35
  else if (lv === 2) score += 25
  else if (lv === 4) score -= 35
  else if (lv >= 5) score -= 50

  if (job.salaryText) score += 8
  if (job.remote || job.tag === 'Remote') score += 6

  const ts = Date.parse(job.publishedAt ?? job.fetchedAt ?? '')
  if (Number.isFinite(ts)) {
    const ageDays = Math.max(0, ((opts.now ?? Date.now()) - ts) / 86_400_000)
    score += Math.max(0, 14 - Math.floor(ageDays))
  }
  return score
}
