const SKILL_RE = /\b(AI|GenAI|LLM|RAG|LangChain|PyTorch|TensorFlow|Python|FastAPI|Django|Flask|TypeScript|JavaScript|React|Next\.js|Node\.js|AWS|Azure|GCP|Docker|Kubernetes|Cybersecurity|AppSec|Vector DB|PostgreSQL)\b/gi
const EXP_RE = /\b(\d{1,2}\s*(?:\+|[-–to]+\s*\d{1,2})?\s*(?:yr|yrs|year|years)(?:\s+of\s+experience)?|fresher|new grad|internship)\b/i

/** Strips HTML tags and normalizes whitespace into a clean summary string. */
export function cleanJobText(raw: string | undefined | null, maxLen = 460): string {
  if (!raw) return ''
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen)
}

/** Extracts experience-year hint and normalized skill tags from job description text. */
export function extractJobContext(text: string): { experience?: string; skills?: string[] } {
  if (!text) return {}
  const exp = EXP_RE.exec(text)?.[1]?.trim()
  const found = [...new Set((text.match(SKILL_RE) ?? []).map((s) => s.trim()))].slice(0, 8)
  return { ...(exp ? { experience: exp } : {}), ...(found.length ? { skills: found } : {}) }
}
