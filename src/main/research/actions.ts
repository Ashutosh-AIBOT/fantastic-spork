export type Action =
  | { action: 'search_rag'; query: string }
  | { action: 'find_public_api'; query: string; category?: string }
  | { action: 'find_mcp_server'; query: string }
  | { action: 'read_page'; url: string }
  | { action: 'web_search'; query: string }
  | { action: 'ask_agent'; agent: 'hermes'; question: string }
  | { action: 'connector_call'; provider: string; operation: string; input: Record<string, unknown> }
  | { action: 'finish'; answer: string; cites: number[] }
export interface Observation { id: number; kind: string; text: string; url?: string; sourceDate?: number | null; fetchedAt: number }
export const ACTION_NAMES = ['search_rag', 'find_public_api', 'find_mcp_server', 'read_page', 'web_search', 'ask_agent', 'connector_call', 'finish'] as const

const KEYS: Record<string, readonly string[]> = {
  search_rag: ['action', 'query'], find_public_api: ['action', 'query', 'category'], find_mcp_server: ['action', 'query'], read_page: ['action', 'url'], web_search: ['action', 'query'], ask_agent: ['action', 'agent', 'question'],
  connector_call: ['action', 'provider', 'operation', 'input'], finish: ['action', 'answer', 'cites']
}
/** The first balanced `{ ... }` object in a text (a model that talks before or after its JSON still parses). */
export function extractJsonObject(text: string): unknown | null {
  for (let at = text.indexOf('{'); at >= 0; at = text.indexOf('{', at + 1)) {
    let depth = 0; let str = false; let esc = false
    for (let i = at; i < text.length; i++) {
      const c = text[i]!
      if (str) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') str = false; continue }
      if (c === '"') str = true; else if (c === '{') depth++; else if (c === '}' && --depth === 0) { try { return JSON.parse(text.slice(at, i + 1)) } catch { break } }
    }
  }
  return null
}
const text = (v: unknown, max = 2000): v is string => typeof v === 'string' && v.length > 0 && v.length <= max
const http = (v: unknown): v is string => { if (!text(v, 2048)) return false; try { return /^https?:$/.test(new URL(v).protocol) } catch { return false } }

/** One action from the model's text: the JSON is checked against its schema, unknown keys and non-http(s) links are refused. */
export function parseAction(raw: string): { ok: true; action: Action } | { ok: false; error: string } {
  const o = extractJsonObject(raw) as Record<string, unknown> | null
  if (!o || typeof o !== 'object' || Array.isArray(o)) return { ok: false, error: 'No JSON action found.' }
  const name = String(o.action); const keys = KEYS[name]; if (!keys) return { ok: false, error: `Unknown action "${name.slice(0, 40)}".` }
  const extra = Object.keys(o).filter((k) => !keys.includes(k)); if (extra.length) return { ok: false, error: `Unexpected field: ${extra[0]!.slice(0, 40)}.` }
  switch (name) {
    case 'search_rag': case 'find_mcp_server': case 'web_search': return text(o.query, 500) ? { ok: true, action: { action: name, query: o.query } } : { ok: false, error: 'query is required.' }
    case 'find_public_api': return text(o.query, 500) && (o.category === undefined || text(o.category, 80)) ? { ok: true, action: { action: name, query: o.query, ...(o.category ? { category: o.category as string } : {}) } } : { ok: false, error: 'query is required.' }
    case 'read_page': return http(o.url) ? { ok: true, action: { action: name, url: o.url } } : { ok: false, error: 'url must be http or https.' }
    case 'ask_agent': return o.agent === 'hermes' && text(o.question, 1500) ? { ok: true, action: { action: 'ask_agent', agent: o.agent, question: o.question } } : { ok: false, error: 'agent (hermes) and question are required.' }
    case 'connector_call': return text(o.provider, 40) && text(o.operation, 80) && o.input && typeof o.input === 'object' && !Array.isArray(o.input) ? { ok: true, action: { action: name, provider: o.provider, operation: o.operation, input: o.input as Record<string, unknown> } } : { ok: false, error: 'provider, operation and input are required.' }
    default: return text(o.answer, 12_000) && Array.isArray(o.cites) && o.cites.every((n) => Number.isInteger(n)) ? { ok: true, action: { action: 'finish', answer: o.answer, cites: o.cites as number[] } } : { ok: false, error: 'answer and cites are required.' }
  }
}

/** Local mode never asks a model to plan: at most one lookup, chosen by the words of the question. */
export function route(question: string): Action[] {
  const q = question.slice(0, 500)
  if (/\bapis?\b/i.test(q)) return [{ action: 'find_public_api', query: q }]
  if (/\bmcp\b|\bservers?\b/i.test(q)) return [{ action: 'find_mcp_server', query: q }]
  return [{ action: 'search_rag', query: q }]
}

/** Keeps only sentences that cite a real observation ([n]) and links that some observation contained; returns the text and how many sentences were dropped. */
export function buildAnswer(obs: readonly Observation[], draft: string): { text: string; dropped: number } {
  const ids = new Set(obs.map((o) => o.id)); const known = new Set(obs.flatMap((o) => `${o.text} ${o.url ?? ''}`.match(/https?:\/\/[^\s<>)\]"']+/g) ?? []).map((u) => u.replace(/[.,;:!?]+$/, '')))
  let dropped = 0; const keep: string[] = []
  // A model often puts the citation on its own line after the sentence; join it back, or the sentence is dropped and only "[6]" is left.
  const joined = draft.replace(/[ \t]*\n[ \t]*((?:\[\d+\][ \t]*)+)(?=\n|$)/g, ' $1')
  for (const line of joined.split('\n')) {
    const parts = line.split(/(?<=[.!?])\s+(?!\[\d+\])/)
    const kept = parts.filter((sentence) => { if (!sentence.trim()) return true; const refs = [...sentence.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])); const ok = refs.length > 0 && refs.every((n) => ids.has(n)); if (!ok) dropped++; return ok })
    if (kept.length) keep.push(kept.join(' ').trim())
  }
  const text = keep.join('\n').replace(/https?:\/\/[^\s<>)\]"']+/g, (u) => (known.has(u.replace(/[.,;:!?]+$/, '')) ? u : '')).replace(/[ \t]+\n/g, '\n').trim()
  // Nothing but citation marks left is no answer.
  return { text: /[\p{L}\p{N}]/u.test(text.replace(/\[\d+\]/g, '')) ? text : '', dropped }
}

/**
 * What the person sees at the end of a Deep/Timeline answer (ticket A4): the supported text, an honest note when some claims were
 * left out for having no source, and, when nothing could be supported, what was read and what to try, never a bare apology.
 */
export function finalAnswer(obs: readonly Observation[], b: { text: string; dropped: number }): string {
  if (b.text) return b.dropped > 0 ? `${b.text}\n\n_${b.dropped} claim(s) were left out because no page I read supported them._` : b.text
  const read = obs.filter((o) => o.url).slice(0, 5).map((o) => `- ${o.url}`)
  return ['I could not support an answer with sources from what I read.', read.length ? `**What I read**\n${read.join('\n')}` : '**What I read**\n- nothing yet (no page or stored fact matched)', '**What to try**\n- ask a narrower question\n- or give Deep more time, or switch the question to Toolkit/Timeline'].join('\n\n')
}
