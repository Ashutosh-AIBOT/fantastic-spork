import { matchCardTypes } from '../../shared/card-match'
import { resolvePersonSlug } from '../../shared/person-cards'
import { slugOfCard } from '../../shared/profile-home'
import type { CardControl, ToolOutcome } from '../card-control'

export type XomniChatFn = (messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>, projectId?: string) => Promise<string | null>

interface PlannedOp {
  op: 'none' | 'list_cards' | 'create_card' | 'update_card' | 'trash_card' | 'restore_card' | 'list_trash' | 'add_schedule' | 'ask_card' | 'run_task' | 'content_studio' | 'suggest_card'
  projectId?: string
  cardName?: string
  name?: string
  cardType?: string
  clientName?: string
  description?: string
  platforms?: string[]
  workflowStatus?: string
  schedule?: { title: string; type?: 'daily' | 'weekly'; time?: string; day?: number }
  question?: string
  task?: string
  channel?: string
  topic?: string
  requirement?: string
}

const CARD_INTENT_RE = /\b(card|cards|freelanc\w*|content\s*creat\w*|job\s*apply|create|add|make|new|edit|rename|update|delete|trash|remove|restore|recover|schedule|check-?in|delegate|ask\s+.*card|tell\s+.*card|clip|video|suggest|31|32)\b/i

function personIdOfHome(projectId: string): string {
  const slug = slugOfCard(projectId)
  return slug ? `vp-person-${resolvePersonSlug(slug)}` : 'vp-person-ashutosh'
}

function outcomeText(o: ToolOutcome): unknown {
  if (o.status === 'done') return o.result
  if (o.status === 'queued') return { queued: true, approvalId: o.approvalId, summary: o.message }
  throw new Error(o.error)
}

function findCardByRef(cards: Array<{ id: string; name: string; clientName?: string }>, ref?: string): string | undefined {
  if (!ref) return cards.length === 1 ? cards[0]?.id : undefined
  const q = ref.trim().toLowerCase()
  return cards.find((c) => c.id.toLowerCase() === q)?.id
    ?? cards.find((c) => c.name.toLowerCase() === q || (c.clientName ?? '').toLowerCase() === q)?.id
    ?? cards.find((c) => c.name.toLowerCase().includes(q) || (c.clientName ?? '').toLowerCase().includes(q))?.id
}

function formatSuggestion(req: string, llmIdea?: string): string {
  const r = matchCardTypes(req)
  if (r.bestReady && r.matches[0]?.card.id === r.bestReady.id && r.matches[0].score >= 3) {
    return `Your requirement matches a ready card: **${r.bestReady.label}** (\`${r.bestReady.id}\`) — ${r.bestReady.description}\n\nAsk me to create it anytime (for example: *"Create a ${r.bestReady.label.replace(/^[^ ]+ /, '')} card named My Workspace"*).`
  }
  if (r.bestComingSoon) {
    return [
      `This fits **${r.bestComingSoon.label}** (\`${r.bestComingSoon.id}\`) in the 32-card catalog, which is currently **Coming soon** (not enabled yet).`,
      `- **Existing spec:** ${r.bestComingSoon.description}`,
      `- **How it should work when built:** L12 isolated card based on the Freelancer cockpit (Tabs + Xomni agent + Schedules + A2A link back to Profile Home).`,
      r.bestReady ? `- **Immediate workaround:** You can create **${r.bestReady.label}** (\`${r.bestReady.id}\`) today if you want an active workspace right now.` : ''
    ].filter(Boolean).join('\n')
  }
  return llmIdea?.trim() || [
    `None of the existing 32 card types is an exact fit for "${req}", so no card was created automatically.`,
    '',
    '### Suggested New Card Concept',
    `- **Suggested Name & Icon:** 🧩 Custom ${req.slice(0, 40)} Card`,
    '- **Base Structure:** Built on the L12 Freelancer base card (isolated tabs, Xomni card agent, Schedules & checks, Activity/Report logs, A2A reporting to Profile Home).',
    '- **Recommended Tabs:** Overview Dashboard, Connected Web/API Sources, Xomni Automation Chat, Schedules.',
    '- **How it works:** Runs its own scheduled/manual tasks inside its isolated session and reports summaries back to Profile Home via `ask_card_agent` and Report Centre.'
  ].join('\n')
}

async function planWithChat(chat: XomniChatFn | undefined, message: string, cards: Array<{ id: string; name: string; cardType?: string; clientName?: string }>, trashed: Array<{ id: string; name: string; daysLeft?: number }>, projectId: string): Promise<PlannedOp | null> {
  if (!chat) return null
  const sys = [
    'You are the Profile Home Xomni router. Return ONLY one JSON object describing what to do:',
    '{"op":"none|list_cards|create_card|update_card|trash_card|restore_card|list_trash|add_schedule|ask_card|run_task|content_studio|suggest_card", ...}',
    'Use create_card ONLY for ready card types: freelance, content_creation, auto_job_apply, personal_study_goal. If the request fits a Coming Soon card or none of the 32 cards, use suggest_card with requirement.',
    'Use trash_card when asked to delete or remove a card (moves to 7-day Trash), restore_card to bring back a trashed card with history, list_trash to view Trash.',
    'Fields: name, cardType, clientName, description, platforms (array of platform IDs), schedule ({title,type,time}), projectId, cardName, workflowStatus, question, task, channel, topic, requirement.',
    'If the user is just asking a general question unrelated to cards/projects/tasks, return {"op":"none"}.'
  ].join('\n')
  const cardList = cards.map((c) => `- ${c.name} (id=${c.id}, type=${c.cardType ?? 'freelance'}, client=${c.clientName ?? c.name})`).join('\n') || '(no L12 cards yet)'
  const trashList = trashed.length ? `\nTrashed cards:\n${trashed.map((c) => `- ${c.name} (id=${c.id}, ${c.daysLeft ?? 7}d left)`).join('\n')}` : ''
  try {
    const raw = await chat([{ role: 'system', content: sys }, { role: 'user', content: `Active cards:\n${cardList}${trashList}\n\nUser message: ${message}` }], projectId)
    const m = raw ? /\{[\s\S]*\}/.exec(raw) : null
    if (!m) return null
    return JSON.parse(m[0]) as PlannedOp
  } catch { return null }
}

function deterministicOp(message: string, cards: Array<{ id: string; name: string; clientName?: string }>, trashed: Array<{ id: string; name: string; clientName?: string }>): PlannedOp {
  const trimmed = message.trim()
  const low = trimmed.toLowerCase()
  if (/^(list|show|view|check)\s+(?:my\s+)?(?:trashed|deleted)\s+cards?\b|^show\s+trash$/i.test(low)) return { op: 'list_trash' }
  if (/^(list|show|my)\s+(project\s+)?cards?\b/i.test(low)) return { op: 'list_cards' }
  const delMatch = /^(?:delete|trash|remove)\s+(?:the\s+|my\s+)?(.+?)(?:\s+card)?$/i.exec(trimmed)
  if (delMatch) { const pid = findCardByRef(cards, delMatch[1]); return { op: 'trash_card', ...(pid ? { projectId: pid } : { cardName: delMatch[1]!.trim() }) } }
  const resMatch = /^(?:restore|recover|undelete)\s+(?:the\s+|my\s+)?(.+?)(?:\s+card)?$/i.exec(trimmed)
  if (resMatch) { const pid = findCardByRef(trashed, resMatch[1]); return { op: 'restore_card', ...(pid ? { projectId: pid } : { cardName: resMatch[1]!.trim() }) } }
  const createMatch = /^(?:create|make|add)\s+(?:a\s+|an\s+)?(freelancer?|content(?:\s+creation)?|auto\s*job\s*apply|personal\s*study\s*goals?)\s+card(?:\s+(?:named|called)\s+|\s*[:\-]\s*|\s+)(.+)$/i.exec(trimmed)
  if (createMatch) {
    const t = createMatch[1]!.toLowerCase()
    const cardType = t.startsWith('content') ? 'content_creation' : t.startsWith('auto') ? 'auto_job_apply' : t.startsWith('personal') ? 'personal_study_goal' : 'freelance'
    return { op: 'create_card', cardType, name: createMatch[2]!.trim().slice(0, 120) }
  }
  const suggestMatch = /^(?:suggest|which|fit)\s+.*card.*?(?:for|:)\s*(.+)$/i.exec(trimmed)
  if (suggestMatch) return { op: 'suggest_card', requirement: suggestMatch[1]!.trim() }
  const askMatch = /^(?:ask|query)\s+([^:]+):\s*(.+)$/i.exec(trimmed)
  if (askMatch) {
    const pid = findCardByRef(cards, askMatch[1])
    if (pid) return { op: 'ask_card', projectId: pid, question: askMatch[2]!.trim() }
  }
  const runMatch = /^(?:run|delegate|execute)\s+([^:]+):\s*(.+)$/i.exec(trimmed)
  if (runMatch) {
    const pid = findCardByRef(cards, runMatch[1])
    if (pid) return { op: 'run_task', projectId: pid, task: runMatch[2]!.trim() }
  }
  const handoverMatch = /^handover\s+(.+?)\s+to\s+(xomni|hermes|openclaw)\b/i.exec(trimmed)
  if (handoverMatch) {
    const pid = findCardByRef(cards, handoverMatch[1])
    if (pid) return { op: 'run_task', projectId: pid, task: `handover to ${handoverMatch[2]}` }
  }
  return { op: 'none' }
}

/** Routes Profile Home Xomni chat messages to CardControl operations (create, edit, schedule, A2A ask/task, or 31-card suggestion). */
export async function orchestrateProfileXomni(opts: {
  control: CardControl
  projectId: string
  message: string
  chat?: XomniChatFn
}): Promise<string | null> {
  const ctx = { personId: personIdOfHome(opts.projectId), caller: 'xomni' }
  const cards = outcomeText(await opts.control.call('list_profile_projects', {}, ctx)) as Array<{ id: string; name: string; cardType?: string; clientName?: string; description?: string; workflowStatus?: string }>
  const trashed = outcomeText(await opts.control.call('list_trashed_projects', {}, ctx)) as Array<{ id: string; name: string; cardType?: string; clientName?: string; deletedAt?: string; daysLeft?: number }>
  const low = opts.message.toLowerCase()
  const mentionsOwnedCard = [...cards, ...trashed].some((c) => c.name.length >= 3 && low.includes(c.name.toLowerCase()))
  if (!CARD_INTENT_RE.test(opts.message) && !mentionsOwnedCard) return null
  const planned = (await planWithChat(opts.chat, opts.message, cards, trashed, opts.projectId)) ?? deterministicOp(opts.message, cards, trashed)
  if (!planned || planned.op === 'none') return null

  if (planned.op === 'list_trash') {
    if (trashed.length === 0) return 'Trash is empty. No deleted cards are waiting in the 7-day recovery bin.'
    return `Trashed cards (${trashed.length} — auto-deleted permanently after 7 days):\n${trashed.map((c) => `- **${c.name}** (\`${c.id}\` · ${c.daysLeft ?? 7}d left)`).join('\n')}`
  }

  if (planned.op === 'list_cards') {
    if (cards.length === 0) return 'No project cards created under this profile yet. Ask me to create a **Freelancer**, **Content Creation**, or **Auto Job Apply** card, or describe your workflow and I will check all 31 card types.'
    return `Active project cards (${cards.length}):\n${cards.map((c) => `- **${c.name}** (\`${c.id}\` · ${c.cardType ?? 'freelance'} · ${c.workflowStatus ?? 'active'})${c.description ? ` — ${c.description}` : ''}`).join('\n')}`
  }

  if (planned.op === 'suggest_card') {
    const req = planned.requirement || opts.message
    let llmIdea: string | undefined
    if (opts.chat && !matchCardTypes(req).bestReady && !matchCardTypes(req).bestComingSoon) {
      llmIdea = (await opts.chat([{ role: 'system', content: 'None of the 31 existing Cosmic Browser cards fits. Propose ONE new L12 card spec clearly in Markdown (Name & Icon, Base Structure = Freelancer cockpit, Preset Tabs, Powers, Schedules, A2A Reporting to Profile Home). Do not claim a card was created.' }, { role: 'user', content: req }], opts.projectId)) ?? undefined
    }
    return formatSuggestion(req, llmIdea)
  }

  if (planned.op === 'create_card') {
    const ct = planned.cardType || 'freelance'
    const res = matchCardTypes(ct)
    const exact = res.allTypes.find((t) => t.id === ct)
    if (exact && !exact.ready) return formatSuggestion(`${exact.label}: ${opts.message}`)
    const made = outcomeText(await opts.control.call('create_profile_project', {
      name: planned.name || 'New Project Card',
      cardType: exact?.ready ? exact.id : 'freelance',
      ...(planned.clientName ? { clientName: planned.clientName } : {}),
      ...(planned.description ? { description: planned.description } : {}),
      ...(planned.platforms?.length ? { platforms: planned.platforms } : {}),
      ...(planned.schedule?.title ? { schedule: planned.schedule } : {})
    }, ctx)) as { id: string; name: string; cardType: string }
    return `Created **${made.name}** (\`${made.id}\`, type \`${made.cardType}\`) under your profile. It now appears on that card type's sidebar page and **All Profile Cards**.`
  }

  if (planned.op === 'restore_card') {
    const restoreId = findCardByRef(trashed, planned.projectId || planned.cardName)
    if (!restoreId) return 'Tell me which trashed card you want to restore.'
    const restored = outcomeText(await opts.control.call('restore_profile_project', { projectId: restoreId }, ctx)) as { id: string; name: string }
    return `Restored **${restored.name}** (\`${restored.id}\`) with all history, chats, sources, and schedules intact. It is back on its sidebar page and **All Profile Cards**.`
  }

  const targetId = findCardByRef(cards, planned.projectId || planned.cardName)
  if (planned.op === 'trash_card') {
    if (!targetId) return 'Tell me which project card you want to delete.'
    const moved = outcomeText(await opts.control.call('trash_profile_project', { projectId: targetId }, ctx)) as { trashed: string; name: string; daysLeft: number }
    return `Moved **${moved.name}** (\`${moved.trashed}\`) to **Trash** for **${moved.daysLeft} days** (all chat history, messages, and sources are kept safe). Open **All Profile Cards → Trash** anytime to **Restore** it or **Delete Permanently**, or it will auto-delete permanently after 7 days.`
  }
  if (planned.op === 'update_card') {
    if (!targetId) return 'Tell me which project card you want to edit.'
    const updated = outcomeText(await opts.control.call('update_profile_project', {
      projectId: targetId,
      ...(planned.name ? { name: planned.name } : {}),
      ...(planned.clientName ? { clientName: planned.clientName } : {}),
      ...(planned.description ? { description: planned.description } : {}),
      ...(planned.workflowStatus ? { workflowStatus: planned.workflowStatus } : {})
    }, ctx)) as { id: string; name: string }
    return `Updated **${updated.name}** (\`${updated.id}\`).`
  }

  if (planned.op === 'add_schedule' && planned.schedule?.title) {
    const s = planned.schedule
    const added = outcomeText(await opts.control.call('add_card_check', {
      ...(targetId ? { cardId: targetId } : {}),
      title: s.title, type: s.type ?? 'daily', time: s.time ?? '09:00', ...(typeof s.day === 'number' ? { day: s.day } : {})
    }, ctx)) as { title: string; cardId: string }
    return `Scheduled **${added.title}** on \`${added.cardId}\`.`
  }

  if (planned.op === 'ask_card') {
    if (!targetId) return 'Which project card should I ask? Name one of your cards.'
    const ans = outcomeText(await opts.control.call('ask_card_agent', { projectId: targetId, question: planned.question || opts.message }, ctx)) as { cardName: string; answer: string }
    return `**From ${ans.cardName} agent (A2A):**\n\n${ans.answer}`
  }

  if (planned.op === 'run_task') {
    if (!targetId) return 'Which project card should run that task? Name one of your cards.'
    const res = outcomeText(await opts.control.call('run_card_agent_task', {
      projectId: targetId, task: planned.task || opts.message, ...(planned.channel ? { channel: planned.channel } : {})
    }, ctx)) as { cardName: string; reply: string }
    return `**${res.cardName} task result:**\n\n${res.reply}`
  }

  if (planned.op === 'content_studio') {
    if (!targetId) return 'Which Content Creation card should run the studio?'
    const res = outcomeText(await opts.control.call('content_studio_create', { projectId: targetId, topic: planned.topic || opts.message }, ctx)) as { summary: string }
    return res.summary
  }

  return null
}
