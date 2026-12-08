import { CARD_TYPES } from './card-types'

/** The prompts of the Xomni modes and the one-click starters, shared by the chat and the day brain (main). */
export type ChatMode = 'normal' | 'goals' | 'system'

/** Ready cards and what each card owns, injected into Goals mode so plans route each task to the right card. */
export const goalCardFacts = (): string =>
  CARD_TYPES.filter((c) => c.ready).map((c) => `- ${c.id} (${c.label}): ${c.description}`).join('\n')

/** One-click starters shown under the mode switch: the question is sent in that mode (the manual forms of the morning digest and the plan review). */
export const QUICK: Record<ChatMode, ReadonlyArray<{ id: string; label: string; text: string }>> = {
  normal: [],
  goals: [],
  system: [
    { id: 'digest', label: 'Morning digest', text: 'Read today\'s most important scraped items with the knowledge tools, group them by sector and tell me what matters for my goals, with the source of each item.' },
    { id: 'waiting', label: 'Approvals & health', text: 'What is waiting for my approval, what did the morning routine find, and what should I do first?' }
  ]
}

/** What a background job sends to the agent. Plans and answers only: nothing is changed on the laptop from here. */
export function modePrompt(mode: Exclude<ChatMode, 'normal'>, text: string, facts = ''): string {
  if (mode === 'goals') {
    const cards = facts.trim() || goalCardFacts()
    return [
      'GOALS MODE. The owner states something they want to reach. Turn it into a compact, scannable plan they can start today and route each step to the right card.',
      'Format concisely like AGY:',
      '- Start with `**Goal:** <one crisp line>`',
      '- Include a collapsible `Reasoning:` block (own line `Reasoning:` followed by 2–3 short bullets on card routing & tradeoffs)',
      '- Include a collapsible `Skills & tools:` block (own line `Skills & tools:` followed by 1–3 short bullets naming the card tools / MCP / skills needed)',
      '- Then `**Plan**` as numbered 1-line action points, each with `[Card]` and rough minutes',
      '- Then `**Needs your approval**` (one short line if delegating, editing files, installing, or spending)',
      'Tie it to the owner\'s goals and stage. Profile Home plans and delegates card work to that card\'s own agent (create_profile_project / assign_card_task_to_agent / ask_card_agent) after approval. Do not claim to have done anything; this is a plan only.',
      `Cards & owners:\n${cards}`,
      'End with ONE fenced ```json block listing today\'s tasks: [{"title":"...","card":"<card id>","minutes":30,"priority":1,"reason":"..."}] (priority 1 = most important, minutes 5 to 480, at most 8 tasks). Nothing after the block.',
      `Goal: ${text}`
    ].join('\n')
  }
  return [
    'SYSTEM MODE. The owner asks about the laptop\'s own routines (morning routine, scans, backups, cleanups) and today\'s checks.',
    'Use only the facts below; if they do not answer the question, say what is missing.',
    'Answer with: the answer first, then **What ran**, **What needs you**, **Next**.',
    facts ? `Facts:\n${facts}` : 'Facts: none available right now.',
    `Question: ${text}`
  ].join('\n')
}

/** The system jobs as plain lines for the System prompt. */
export const systemFacts = (jobs: ReadonlyArray<{ title: string; cadenceText: string; lastRun: string | null; lastOutcome: string; detail?: string }>, morning?: string): string =>
  [...jobs.map((j) => `- ${j.title} (${j.cadenceText}): last run ${j.lastRun ?? 'never'}, result ${j.lastOutcome}${j.detail ? `, ${j.detail}` : ''}`), morning ? `Morning: ${morning}` : ''].filter(Boolean).join('\n')
