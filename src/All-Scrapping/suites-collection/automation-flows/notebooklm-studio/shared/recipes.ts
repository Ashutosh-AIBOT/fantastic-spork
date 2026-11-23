import type { OutputDef, OutputKind } from './types'

const FOCUS: { key: string; label: string; hint: string } = { key: 'focus', label: 'Focus', hint: 'What it should concentrate on, in your words' }
const LANG = { key: 'language', label: 'Language', hint: 'For example English, Hindi, Spanish' } as const
/** What NotebookLM's Studio can make from a notebook, and the choices that go into its Customise box. */
export const OUTPUTS: readonly OutputDef[] = [
  { kind: 'audio', label: 'Audio Overview', icon: '🎙️', what: 'A two-host spoken conversation about your sources (a podcast episode).', options: [{ key: 'format', label: 'Format', choices: ['Deep Dive', 'Brief', 'Critique', 'Debate'] }, { key: 'length', label: 'Length', choices: ['Default', 'Shorter', 'Longer'] }, LANG, { key: 'audience', label: 'Audience', hint: 'Who is listening' }, FOCUS] },
  { kind: 'video', label: 'Video Overview', icon: '🎬', what: 'A narrated slide video of your sources.', options: [{ key: 'format', label: 'Format', choices: ['Explainer', 'Brief'] }, { key: 'style', label: 'Visual style', choices: ['Auto', 'Classic', 'Whiteboard', 'Watercolor', 'Anime', 'Retro print'] }, LANG, FOCUS] },
  { kind: 'mindmap', label: 'Mind Map', icon: '🧠', what: 'An interactive map of the ideas and how they connect.', options: [FOCUS] },
  { kind: 'report', label: 'Report', icon: '📄', what: 'A written document built from the sources.', options: [{ key: 'type', label: 'Type', choices: ['Briefing doc', 'Study guide', 'Blog post', 'Custom'] }, { key: 'tone', label: 'Tone', choices: ['Neutral', 'Friendly', 'Formal', 'Punchy'] }, { key: 'audience', label: 'Audience', hint: 'Who will read it' }, LANG, FOCUS] },
  { kind: 'flashcards', label: 'Flashcards', icon: '🗂️', what: 'Question and answer cards to learn the material.', options: [{ key: 'count', label: 'Number', choices: ['Standard', 'Fewer', 'More'] }, { key: 'difficulty', label: 'Difficulty', choices: ['Medium', 'Easy', 'Hard'] }, FOCUS] },
  { kind: 'quiz', label: 'Quiz', icon: '❓', what: 'A multiple-choice quiz on the sources.', options: [{ key: 'count', label: 'Number', choices: ['Standard', 'Fewer', 'More'] }, { key: 'difficulty', label: 'Difficulty', choices: ['Medium', 'Easy', 'Hard'] }, FOCUS] },
  { kind: 'infographic', label: 'Infographic', icon: '📊', what: 'A one-page visual summary.', options: [{ key: 'orientation', label: 'Shape', choices: ['Landscape', 'Portrait', 'Square'] }, { key: 'detail', label: 'Detail', choices: ['Standard', 'Concise', 'Detailed'] }, LANG, FOCUS] },
  { kind: 'slides', label: 'Slide deck', icon: '🖼️', what: 'A presentation of the key points.', options: [{ key: 'format', label: 'Format', choices: ['Detailed deck', 'Presenter slides'] }, { key: 'length', label: 'Length', choices: ['Default', 'Short'] }, LANG, { key: 'audience', label: 'Audience', hint: 'Who is watching' }, FOCUS] }
]
export const outputOf = (k: OutputKind): OutputDef => OUTPUTS.find((o) => o.kind === k)!

/** The choices of a recipe filled in: the first choice of each list, and the notebook's own language. */
export function defaultOptions(kind: OutputKind, language = ''): Record<string, string> {
  const out: Record<string, string> = {}
  for (const o of outputOf(kind).options) out[o.key] = o.choices ? o.choices[0]! : o.key === 'language' ? language : ''
  return out
}

/** The text to paste into NotebookLM's Customise box for one output: what to make, for whom, in what voice, about what; only the choices that were filled in. */
export function instructionsFor(kind: OutputKind, options: Record<string, string>, topic: string): string {
  const o = (k: string): string => (options[k] ?? '').trim(); const def = outputOf(kind); const kindWord = o('format') || o('type') || def.label
  const lines = [`Make a ${kindWord.toLowerCase()} ${kind === 'report' ? '' : `(${def.label}) `}about ${topic.trim() || 'the sources in this notebook'}.`.replace(/\s+/g, ' ')]
  if (o('audience')) lines.push(`Audience: ${o('audience')}.`)
  if (o('tone')) lines.push(`Tone: ${o('tone').toLowerCase()}.`)
  if (o('language')) lines.push(`Language: ${o('language')}.`)
  if (o('length') && o('length') !== 'Default') lines.push(`Length: ${o('length').toLowerCase()}.`)
  if (o('style') && o('style') !== 'Auto') lines.push(`Visual style: ${o('style').toLowerCase()}.`)
  for (const k of ['count', 'difficulty', 'orientation', 'detail']) if (o(k) && !['Standard', 'Medium'].includes(o(k))) lines.push(`${k[0]!.toUpperCase()}${k.slice(1)}: ${o(k).toLowerCase()}.`)
  if (o('focus')) lines.push(`Focus on: ${o('focus')}.`)
  lines.push('Use only what is in the sources. Open with a hook, end with the one thing to remember.')
  return lines.join('\n')
}
