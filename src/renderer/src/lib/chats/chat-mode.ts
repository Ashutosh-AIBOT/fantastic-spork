/**
 * The three modes of the Xomni chat (docs/superpowers/specs/2026-11-29-xomni-daily-brain-design.md): Chat answers at once;
 * Goals turns what the owner wants into a plan; System answers about the laptop's own routines. Goals and System run as
 * background jobs, so the chat stays free for other questions while they work.
 */
export type ChatMode = 'normal' | 'goals' | 'system'
export const CHAT_MODES: ReadonlyArray<{ id: ChatMode; label: string; hint: string }> = [
  { id: 'normal', label: 'Chat', hint: 'Ask anything, get an answer now' },
  { id: 'goals', label: 'Goals', hint: 'Say what you want to reach; Xomni drafts the plan' },
  { id: 'system', label: 'System', hint: 'Ask about the laptop\'s own routines and today\'s checks' }
]

/** One-click starters shown under the mode switch: the question is sent in that mode (the manual forms of the morning digest and the plan review). */
export const QUICK: Record<ChatMode, ReadonlyArray<{ id: string; label: string; text: string }>> = {
  normal: [],
  goals: [
    { id: 'plan-day', label: 'Plan my day', text: 'Plan my day around my goals and current stage. Use the morning report and what is already scheduled today. Keep the gaps between tasks small. Check yesterday\'s schedule too: if a task from yesterday was not done, do not add it silently; ask me whether it still matters.' },
    { id: 'review-plan', label: 'Review my plan', text: 'Review today\'s plan so far: what is done, what is late, and what should change? Something is important only if it is a security finding, it clearly serves my stage goals (earning, learning, family safety), or it has a deadline. If nothing important changed, keep the plan and say so. If something did, say what to move or cancel and ask me before cancelling anything.' }
  ],
  system: [
    { id: 'digest', label: 'Morning digest', text: 'Read today\'s most important scraped items with the knowledge tools, group them by sector and tell me what matters for my goals, with the source of each item.' },
    { id: 'waiting', label: 'Approvals & health', text: 'What is waiting for my approval, what did the morning routine find, and what should I do first?' }
  ]
}

const KEY = (id: string): string => `cosmic:chat-mode:${id}`
export function readMode(id: string): ChatMode {
  try { const v = localStorage.getItem(KEY(id)); return v === 'goals' || v === 'system' ? v : 'normal' } catch { return 'normal' }
}
export function saveMode(id: string, mode: ChatMode): void { try { localStorage.setItem(KEY(id), mode) } catch { /* only a convenience */ } }

/** What a background job sends to the agent. Plans and answers only: nothing is changed on the laptop from here. */
export function modePrompt(mode: Exclude<ChatMode, 'normal'>, text: string, facts = ''): string {
  if (mode === 'goals') {
    return [
      'GOALS MODE. The owner states something they want to reach. Turn it into a plan they can start today.',
      'Answer with these sections: **Goal** (one line), **Plan** (numbered steps, each with a rough time), **Needs your approval** (anything that changes files, installs, deletes or spends), **First step now**.',
      'Tie it to the owner\'s goals and stage. Do not claim to have done anything; this is a plan only.',
      'End with ONE fenced ```json block listing today\'s tasks: [{"title":"...","minutes":30,"priority":1,"reason":"..."}] (priority 1 = most important, minutes 5 to 480, at most 8 tasks). Nothing after the block.',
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
