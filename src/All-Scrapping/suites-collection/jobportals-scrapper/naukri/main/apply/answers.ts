import type { NaukriPerson } from '../../../../../../shared/ipc-contract'

export interface Question { label: string; type: string; options: string[] }
/** One drafted answer. `source` says where it came from so the person can judge it: saved by them, taken from the profile, written by their AI, or missing. */
export interface Draft extends Question { value: string | null; source: 'saved' | 'profile' | 'ai' | 'missing' }

const KEYS: Array<[RegExp, string]> = [
  [/notice/i, 'notice period'], [/(current|present).*(ctc|salary|compensation)|(ctc|salary).*(current|present)/i, 'current ctc'],
  [/(expected|desired).*(ctc|salary|compensation)|(ctc|salary).*(expected|desired)/i, 'expected ctc'], [/(current|present).*(location|city)|where .*(based|located|stay)/i, 'current location'],
  [/prefer.*(location|city)/i, 'preferred location'], [/relocat/i, 'willing to relocate']
]
const norm = (s: string): string => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()

/** The option a value means: an exact match, one that contains it, or yes/no for a yes answer. Null when none fits (the answer is then not used). */
export function pickOption(value: string, options: readonly string[]): string | null {
  if (options.length === 0) return value
  const v = norm(value)
  return options.find((o) => norm(o) === v) ?? options.find((o) => v && (norm(o).includes(v) || v.includes(norm(o)))) ?? null
}

function fromPerson(q: Question, p: NaukriPerson): { value: string; source: 'saved' | 'profile' } | null {
  const key = KEYS.find(([re]) => re.test(q.label))?.[1]
  const saved = (key && p.answers[key]) || p.answers[norm(q.label)]
  if (saved) return { value: saved, source: 'saved' }
  if (/(total|years? of)?\s*experience/i.test(q.label) && /year/i.test(q.label)) return { value: String(p.experienceYears), source: 'profile' }
  if (/^(your |full )?name\b/i.test(q.label) && p.name) return { value: p.name, source: 'profile' }
  if (/e-?mail/i.test(q.label) && p.email) return { value: p.email, source: 'profile' }
  if (/(phone|mobile|contact number)/i.test(q.label) && p.phone) return { value: p.phone, source: 'profile' }
  return null
}

/**
 * Draft an answer for every question Naukri asks. Order: what the person saved, then facts from the profile, then (only if given) the person's own AI,
 * which is told to answer from the resume and to say UNKNOWN when it does not know. Nothing else is invented: no answer = `missing`, and the person decides.
 */
export async function draftAnswers(qs: readonly Question[], p: NaukriPerson, ask?: (label: string, options: string[]) => Promise<string | null>): Promise<Draft[]> {
  return Promise.all(qs.map(async (q): Promise<Draft> => {
    const own = fromPerson(q, p)
    const fit = own ? pickOption(own.value, q.options) : null
    if (own && fit) return { ...q, value: fit, source: own.source }
    const said = ask ? await ask(q.label, q.options).catch(() => null) : null
    const ai = said && !/^unknown$/i.test(said.trim()) ? pickOption(said.trim(), q.options) : null
    return ai ? { ...q, value: ai, source: 'ai' } : { ...q, value: null, source: 'missing' }
  }))
}
