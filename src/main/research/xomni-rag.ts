import { ALL_XOMNI_FILES, readCardFile, type CardFilesDirs } from '../skills-evolution/card-files-store'

export interface RagChunk {
  source: string
  score: number
  text: string
}

const STOP_WORDS = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'what', 'when', 'where', 'have', 'are', 'was', 'were', 'how', 'can', 'you'])

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9_.-]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
}

function chunkText(text: string, maxChunkChars = 480): string[] {
  const paras = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
  const out: string[] = []
  let buf = ''
  for (const p of paras) {
    if (buf.length + p.length + 2 > maxChunkChars && buf) {
      out.push(buf)
      buf = p.slice(0, maxChunkChars)
    } else {
      buf = buf ? `${buf}\n\n${p}` : p.slice(0, maxChunkChars)
    }
  }
  if (buf) out.push(buf)
  return out
}

/**
 * Bounded, chunked RAG retrieval over a card's Xomni files (`~/.cosmic/card-xomni/<cardId>/`)
 * and optional external corpus hits (supports multi-GB <= 100 GB indexed corpora without prompt bloat).
 */
export function retrieveCardXomniRag(
  cardId: string,
  query: string,
  opts?: { maxChars?: number; dirs?: CardFilesDirs; extraChunks?: Array<{ source: string; text: string }> }
): { snippet: string; chunks: RagChunk[] } {
  const maxChars = opts?.maxChars ?? 2200
  const qTokens = tokenize(query)
  const candidates: RagChunk[] = []

  for (const filename of ALL_XOMNI_FILES) {
    const file = readCardFile(cardId, filename, opts?.dirs)
    if (!file.content.trim()) continue
    for (const chunk of chunkText(file.content)) {
      const cLow = chunk.toLowerCase()
      const hits = qTokens.reduce((acc, t) => acc + (cLow.includes(t) ? 1 : 0), 0)
      const priorityBoost = filename === 'guardrails.md' || filename === 'custom-rules.md' ? 0.5 : 0
      candidates.push({ source: filename, score: hits + priorityBoost, text: chunk })
    }
  }

  for (const extra of opts?.extraChunks ?? []) {
    const cLow = extra.text.toLowerCase()
    const hits = qTokens.reduce((acc, t) => acc + (cLow.includes(t) ? 1 : 0), 0)
    if (hits > 0) candidates.push({ source: extra.source, score: hits, text: extra.text.slice(0, 480) })
  }

  candidates.sort((a, b) => b.score - a.score)
  const selected: RagChunk[] = []
  let used = 0
  for (const c of candidates) {
    if (c.score <= 0 && selected.length >= 2) break
    const line = `[${c.source}] ${c.text}`
    if (used + line.length + 2 > maxChars) break
    selected.push(c)
    used += line.length + 2
  }

  return {
    snippet: selected.map((c) => `[${c.source}]\n${c.text}`).join('\n\n'),
    chunks: selected
  }
}
