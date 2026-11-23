import type { Job, JobStatus, Notebook, OutputKind } from './types'
import { outputOf } from './recipes'

export const STATUSES: readonly JobStatus[] = ['planned', 'prepared', 'generated', 'published']
export const STATUS_LABEL: Record<JobStatus, string> = { planned: 'Planned', prepared: 'Prepared', generated: 'Generated', published: 'Published' }
const id = (p: string): string => `${p}-${Math.random().toString(36).slice(2, 9)}`
export const newId = id

/** The steps to follow in NotebookLM for one job, in order, with what to copy for each. */
export function stepsFor(nb: Notebook, job: Job): Array<{ label: string; copy?: string }> {
  const links = nb.sources.filter((s) => s.kind === 'url' || s.kind === 'youtube').map((s) => s.value)
  const def = outputOf(job.output)
  return [
    { label: nb.url ? 'Open the notebook' : 'Create a new notebook in NotebookLM and paste its address back here' },
    ...(nb.sources.length ? [{ label: `Add the ${nb.sources.length} source${nb.sources.length === 1 ? '' : 's'} (Add source → paste the links, then the texts)`, copy: links.join('\n') || undefined }] : [{ label: 'Add sources to the notebook' }]),
    { label: `Open Studio → ${def.label} → Customise, and paste the instructions`, copy: job.instructions },
    { label: 'Press Generate and wait until it is ready' },
    { label: 'Open the result, then mark it generated and paste its link here' }
  ]
}

/** A written production brief of one notebook: topic, audience, sources and every job with its status. */
export function briefOf(nb: Notebook, jobs: Job[]): string {
  const mine = jobs.filter((j) => j.notebookId === nb.id)
  return [`# ${nb.name}`, nb.topic ? `Topic: ${nb.topic}` : '', nb.audience ? `Audience: ${nb.audience}` : '', nb.url ? `Notebook: ${nb.url}` : '', '', `## Sources (${nb.sources.length})`, ...nb.sources.map((s) => `- [${s.kind}] ${s.value}${s.note ? ` — ${s.note}` : ''}`), '', `## Outputs (${mine.length})`, ...mine.map((j) => `- ${outputOf(j.output).label} — ${j.status}${j.resultUrl ? ` — ${j.resultUrl}` : ''}${j.note ? ` — ${j.note}` : ''}`)].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n')
}

/** How far a notebook is: jobs by status. */
export function progressOf(jobs: Job[]): Record<JobStatus, number> & { total: number } {
  const out = { planned: 0, prepared: 0, generated: 0, published: 0, total: jobs.length }
  for (const j of jobs) out[j.status]++
  return out
}
export const KINDS_WITH_RESULT_LINK: readonly OutputKind[] = ['audio', 'video', 'mindmap', 'report', 'infographic', 'slides']
