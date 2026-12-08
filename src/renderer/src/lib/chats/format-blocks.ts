/**
 * Splits an agent answer's raw markdown-ish text into structural blocks (table, fenced code,
 * a labelled collapsible section such as "💭 Reasoning:", or plain lines) before the per-line
 * renderer (bullets/links/paragraphs) runs on whatever is left. Pure and React-free so it is
 * cheap to unit test on its own.
 */
export type SectionCategory = 'think' | 'search' | 'read' | 'plan'
export type AnswerBlock =
  | { kind: 'table'; header: string[]; rows: string[][] }
  | { kind: 'code'; lang: string; code: string }
  | { kind: 'section'; label: string; bodyLines: string[]; category: SectionCategory }
  | { kind: 'lines'; lines: string[] }

const SECTION_CATEGORY: Record<string, SectionCategory> = {
  reasoning: 'think', thinking: 'think', analysis: 'think',
  'browser search': 'search', 'web search': 'search', searching: 'search',
  reading: 'read', research: 'read', sources: 'read',
  'skills & tools': 'read', 'skills and tools': 'read', skills: 'read', tools: 'read',
  plan: 'plan', steps: 'plan', actions: 'plan'
}
const categoryOf = (label: string): SectionCategory => {
  const key = label.toLowerCase().replace(/[^a-z& ]/g, '').trim().replace(/:$/, '')
  return SECTION_CATEGORY[key] ?? 'think'
}

const TABLE_ROW_RE = /^\|.*\|\s*$/
const TABLE_SEP_RE = /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/
const CODE_FENCE_RE = /^```(\w*)\s*$/
// Known step-labels the agent emits for its own process ("Reasoning:", "💭 Reasoning:", "Browser search:") —
// deliberately NOT "any capitalized word + colon", so an ordinary lead-in line ("Note:", "Here:") never
// gets swallowed into a collapsible section by mistake.
const SECTION_KEYWORDS = ['reasoning', 'thinking', 'browser search', 'web search', 'searching', 'reading', 'research', 'sources', 'skills & tools', 'skills and tools', 'skills', 'tools', 'plan', 'steps', 'actions', 'analysis']
const SECTION_LABEL_RE = new RegExp(
  `^(?:\\p{Extended_Pictographic}\\uFE0F?\\s*)?(${SECTION_KEYWORDS.join('|')}):\\s*$`,
  'iu'
)

export function splitCells(row: string): string[] {
  return row
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim())
}

export function splitAnswerBlocks(text: string): AnswerBlock[] {
  const rawLines = text.split('\n').map((l) => l.replace(/\s+$/, ''))
  const blocks: AnswerBlock[] = []
  let buf: string[] = []
  const flush = (): void => {
    const trimmed = buf.filter((l, i, a) => l.trim() || (i > 0 && a[i - 1]!.trim()))
    if (trimmed.length) blocks.push({ kind: 'lines', lines: trimmed })
    buf = []
  }

  let i = 0
  while (i < rawLines.length) {
    const line = rawLines[i]!
    const fence = CODE_FENCE_RE.exec(line)
    if (fence) {
      flush()
      const lang = fence[1] ?? ''
      const codeLines: string[] = []
      let j = i + 1
      while (j < rawLines.length && !CODE_FENCE_RE.test(rawLines[j]!)) { codeLines.push(rawLines[j]!); j++ }
      blocks.push({ kind: 'code', lang, code: codeLines.join('\n') })
      i = j + 1
      continue
    }
    if (TABLE_ROW_RE.test(line) && i + 1 < rawLines.length && TABLE_SEP_RE.test(rawLines[i + 1]!.trim())) {
      flush()
      const header = splitCells(line)
      const rows: string[][] = []
      let j = i + 2
      while (j < rawLines.length && TABLE_ROW_RE.test(rawLines[j]!)) { rows.push(splitCells(rawLines[j]!)); j++ }
      blocks.push({ kind: 'table', header, rows })
      i = j
      continue
    }
    const section = SECTION_LABEL_RE.exec(line.trim())
    if (section) {
      flush()
      const label = line.trim()
      const bodyLines: string[] = []
      let j = i + 1
      while (
        j < rawLines.length &&
        !SECTION_LABEL_RE.test(rawLines[j]!.trim()) &&
        !CODE_FENCE_RE.test(rawLines[j]!) &&
        !(TABLE_ROW_RE.test(rawLines[j]!) && j + 1 < rawLines.length && TABLE_SEP_RE.test(rawLines[j + 1]!.trim()))
      ) { bodyLines.push(rawLines[j]!); j++ }
      blocks.push({ kind: 'section', label, bodyLines, category: categoryOf(label) })
      i = j
      continue
    }
    buf.push(line)
    i++
  }
  flush()
  return blocks
}
