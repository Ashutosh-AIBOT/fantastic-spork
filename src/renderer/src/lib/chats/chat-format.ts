/** The shape of answer the person wants, picked with the chips under the composer (remembered per card). Default = the house style. */
export type AnswerFormat = 'auto' | 'short' | 'detailed' | 'steps' | 'table'
export const FORMATS: ReadonlyArray<{ id: AnswerFormat; label: string; hint: string }> = [
  { id: 'auto', label: 'Auto', hint: 'Answer first, short sections' },
  { id: 'short', label: 'Short', hint: 'At most 3 lines' },
  { id: 'detailed', label: 'Detailed', hint: 'Full explanation with headings' },
  { id: 'steps', label: 'Steps', hint: 'A numbered list of steps' },
  { id: 'table', label: 'Table', hint: 'A table where it fits' }
]
const KEY = (id: string): string => `cosmic:chat-format:${id}`
export function readFormat(id: string): AnswerFormat { try { const v = localStorage.getItem(KEY(id)); return FORMATS.some((f) => f.id === v) ? (v as AnswerFormat) : 'auto' } catch { return 'auto' } }
export function saveFormat(id: string, f: AnswerFormat): void { try { localStorage.setItem(KEY(id), f) } catch { /* only a convenience */ } }

const HINTS: Record<Exclude<AnswerFormat, 'auto'>, string> = {
  short: 'Answer format: SHORT. At most 3 lines, no headings.',
  detailed: 'Answer format: DETAILED. A full explanation with headings, bullets and the reasons.',
  steps: 'Answer format: STEPS. A numbered list of concrete steps, each one line.',
  table: 'Answer format: TABLE. Put the main facts in a markdown table, then at most two lines of text.'
}
/** The line added before the question for the one-shot agents; empty for Auto. */
export const formatHint = (f: AnswerFormat): string => (f === 'auto' ? '' : HINTS[f])
