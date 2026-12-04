import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'

/**
 * Stage 1 of the Xomni daily brain (docs/superpowers/specs/2026-11-29-xomni-daily-brain-design.md): every agent
 * (Hermes, OpenClaw, Claude Code, AGY) gets the same answer style and the same small layers of context, so answers are
 * well structured and know who the owner is, what matters today and what the goals are.
 */

/** How every answer should look (read-only default). */
export const HOUSE_STYLE = [
  'How to answer:',
  '- Start with the answer itself in 1–2 plain lines.',
  '- Then short sections with a bold heading and bullets (no walls of text); use a small table only to compare things.',
  '- Add "Next steps" only when there are real ones.',
  '- Say plainly what you could not read or were not allowed to do; never narrate tool calls.',
  '- You are read-only here: you may look things up, never change files or the laptop.'
].join('\n')

/** How Freelancer coding agents should answer (exempt from the read-only restriction). */
export const CODING_HOUSE_STYLE = [
  'How to answer:',
  '- Start with the answer itself in 1–2 plain lines.',
  '- Then short sections with a bold heading and bullets (no walls of text); use a small table only to compare things.',
  '- Add "Next steps" only when there are real ones.',
  '- Say plainly what you could not read or were not allowed to do; never narrate tool calls.',
  '- You are an authorized Freelancer coding agent for this project workspace: you may read, edit, run tests, and execute workspace commands within the project folder.'
].join('\n')

export interface ContextLayers { basic: string; important: string; morning: string; goals: string; /** Items from the Knowledge Desk that touch this question (built per question, never written to a file). */ desk: string }

const BASIC = 'Xomni is the assistant inside the owner\'s Cosmic Browser on their Linux laptop. The owner is Ashutosh. Allowed activities: content creation, gaming, development, systems building. Be direct, kind and practical.'

const clip = (t: string, n: number): string => (t.length > n ? `${t.slice(0, n - 1)}…` : t)

const CONTEXT_DIR = (): string => join(homedir(), '.cosmic', 'context')
/** The morning digest the owner asked Xomni for (System → Morning digest), kept as `digest-<date>.md` so every agent starts the day knowing it (ticket B2). */
export function saveDigest(date: string, text: string, dir = CONTEXT_DIR()): void {
  const t = text.trim()
  if (t) atomicWriteFileSync(join(dir, `digest-${date}.md`), `${t.slice(0, 6000)}\n`)
}
export function digestLayer(date: string, dir = CONTEXT_DIR()): string {
  try { const p = join(dir, `digest-${date}.md`); return existsSync(p) ? `Morning digest ${date} (what mattered in the scraped news):\n${clip(readFileSync(p, 'utf8').trim(), 1500)}` : '' } catch { return '' }
}

/** Today's morning verdict, from the morning report file (empty if there is none yet). */
export function morningLayer(date: string, dir = join(homedir(), '.cosmic', 'morning-reports')): string {
  try {
    const p = join(dir, `${date}.json`)
    if (!existsSync(p)) return ''
    const j = JSON.parse(readFileSync(p, 'utf8')) as { verdict?: { headline?: string; cleanupSummary?: string; vaultSummary?: string }; requiresUserApproval?: boolean }
    const v = j.verdict
    if (!v?.headline) return ''
    return [`Morning report ${date}: ${v.headline}`, v.cleanupSummary, v.vaultSummary, j.requiresUserApproval ? 'Some items wait for the owner\'s approval.' : ''].filter(Boolean).join('\n')
  } catch { return '' }
}

export function buildLayers(opts: { brief?: string; date: string; morningDir?: string; contextDir?: string; desk?: string }): ContextLayers {
  const brief = (opts.brief ?? '').trim()
  return {
    basic: BASIC,
    desk: opts.desk ?? '',
    // The stage goals and life goal live in the profile brief; the top of it is what matters for every answer.
    goals: clip(brief, 1800),
    important: 'Priorities: family safety first, then the $5,000/month runway, then learning and building. Security findings and deadlines outrank everything else.',
    morning: [morningLayer(opts.date, opts.morningDir), digestLayer(opts.date, opts.contextDir)].filter(Boolean).join('\n\n')
  }
}

/** What an agent reads before the question. `layers` picks which parts it needs. */
export function contextPreamble(l: ContextLayers, layers: ReadonlyArray<keyof ContextLayers> = ['basic', 'important', 'morning', 'desk', 'goals'], opts?: { coding?: boolean; workspacePath?: string }): string {
  const titles: Record<keyof ContextLayers, string> = { basic: 'About you', important: 'What matters most', morning: 'Today', goals: 'Owner profile and goals', desk: 'Kept for you (Knowledge Desk)' }
  const parts = layers.map((k) => (l[k] ? `## ${titles[k]}\n${l[k]}` : '')).filter(Boolean)
  if (opts?.coding && opts.workspacePath) parts.unshift(`## Workspace\n${opts.workspacePath}`)
  return [opts?.coding ? CODING_HOUSE_STYLE : HOUSE_STYLE, ...parts].join('\n\n')
}

/** Writes the layers as files (~/.cosmic/context/*.md) so agents that read files (Hermes, OpenClaw) see the same text. */
export function writeLayerFiles(l: ContextLayers, dir = join(homedir(), '.cosmic', 'context')): void {
  for (const [k, v] of Object.entries(l)) if (v && k !== 'desk') atomicWriteFileSync(join(dir, `${k}.md`), `${v}\n`)
  atomicWriteFileSync(join(dir, 'answer-style.md'), `${HOUSE_STYLE}\n`)
}
