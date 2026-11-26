import type { EntryKind, PersonEntry } from '../../../shared/ipc-contract'
import type { CardControlDeps } from '../deps'
import type { CardTool } from '../types'

const KINDS: readonly EntryKind[] = ['target', 'wish', 'try', 'checkin']
/** Chat turns are check-in entries tagged with this channel (older ones only start with `[Chat`). */
export const CHAT_CHANNEL = 'agent-chat'
const isChat = (e: PersonEntry): boolean => e.data.channel === CHAT_CHANNEL || String(e.data.note ?? '').startsWith('[Chat')

const s = (v: unknown): string => (typeof v === 'string' ? v : '')
const entryData = (v: unknown): PersonEntry['data'] => {
  const out: PersonEntry['data'] = {}
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (typeof x === 'string' || typeof x === 'number' || typeof x === 'boolean') out[k] = x
  return out
}
const entryCount = (d: { entries: PersonEntry[] }): number => d.entries.length

/** The person's own card data: answers, the 5 stages, targets, wishes, tries, check-ins and the card chat. */
export function profileTools(d: CardControlDeps): CardTool[] {
  return [
    {
      name: 'get_project_card', title: 'Read the Profile card', tier: 'read',
      description: 'The full Profile Home card as a brief (life goal, 5 stages, bio, ways to earn, streak, recent targets and tries) plus the raw answers and history.',
      input: { type: 'object', properties: {} },
      run: async (_a, ctx) => ({ personId: ctx.personId, brief: await d.brief(ctx.personId), data: await d.people.get(ctx.personId) })
    },
    {
      name: 'set_profile_value', title: 'Set one answer on the card', tier: 'write',
      description: 'Save one answer of the card (key `<page>.<field>`, e.g. `about.bio` or `stage_2_target`). An empty value removes it.',
      input: { type: 'object', properties: { key: { type: 'string', maxLength: 120 }, value: { type: 'string', maxLength: 4000 } }, required: ['key'] },
      run: async (a, ctx) => (await d.people.setValue(ctx.personId, s(a.key), s(a.value))).values
    },
    {
      name: 'update_profile_stage', title: 'Update one of the 5 stages', tier: 'write',
      description: 'Set the target text and/or done flag of stage 1–5 of the "5 Stages to Top 1".',
      input: { type: 'object', properties: { stage: { type: 'integer', minimum: 1, maximum: 5 }, target: { type: 'string', maxLength: 2000 }, done: { type: 'boolean' } }, required: ['stage'] },
      run: async (a, ctx) => {
        if (a.target !== undefined) await d.people.setValue(ctx.personId, `stage_${a.stage}_target`, s(a.target))
        if (a.done !== undefined) await d.people.setValue(ctx.personId, `stage_${a.stage}_done`, String(a.done))
        return { stage: a.stage, updated: true }
      }
    },
    {
      name: 'list_card_entries', title: 'List card history', tier: 'read',
      description: 'Targets, wishes, tries and check-ins of the card, newest first. Filter by kind and/or way to earn.',
      input: { type: 'object', properties: { kind: { type: 'string', enum: KINDS }, way: { type: 'string', maxLength: 60 }, limit: { type: 'integer', minimum: 1, maximum: 500 } } },
      run: async (a, ctx) => (await d.people.get(ctx.personId)).entries
        .filter((e) => (!a.kind || e.kind === a.kind) && (!a.way || e.way === a.way))
        .slice(-(typeof a.limit === 'number' ? a.limit : 100)).reverse()
    },
    {
      name: 'add_card_entry', title: 'Add a card entry', tier: 'write',
      description: 'Add a target, wish, try or check-in. `data` holds its fields (e.g. {title, deadline} or {title, result, success} or {note}).',
      input: { type: 'object', properties: { kind: { type: 'string', enum: KINDS }, way: { type: 'string', maxLength: 60 }, data: { type: 'object' } }, required: ['kind', 'data'] },
      run: async (a, ctx) => {
        const res = await d.people.addEntry(ctx.personId, { kind: a.kind as EntryKind, ...(a.way ? { way: s(a.way) } : {}), data: entryData(a.data) })
        return res.entries[entryCount(res) - 1]
      }
    },
    {
      name: 'update_card_entry', title: 'Edit a card entry', tier: 'write',
      description: 'Merge fields into an existing entry (by id from list_card_entries).',
      input: { type: 'object', properties: { entryId: { type: 'string', maxLength: 80 }, data: { type: 'object' } }, required: ['entryId', 'data'] },
      run: async (a, ctx) => (await d.people.updateEntry(ctx.personId, s(a.entryId), entryData(a.data))).entries.find((e) => e.id === a.entryId)
    },
    {
      name: 'remove_card_entry', title: 'Remove a card entry', tier: 'write',
      description: 'Remove one entry. The removed entry is returned so it can be added back.',
      input: { type: 'object', properties: { entryId: { type: 'string', maxLength: 80 } }, required: ['entryId'] },
      run: async (a, ctx) => {
        const before = (await d.people.get(ctx.personId)).entries.find((e) => e.id === a.entryId)
        if (!before) throw new Error('No such entry.')
        await d.people.removeEntry(ctx.personId, before.id)
        return { removed: before }
      }
    },
    {
      name: 'add_card_target', title: 'Add a target', tier: 'write',
      description: 'Add a target or wish to the card (shortcut of add_card_entry).',
      input: { type: 'object', properties: { title: { type: 'string', maxLength: 500 }, deadline: { type: 'string', maxLength: 100 } }, required: ['title'] },
      run: async (a, ctx) => { const r = await d.people.addEntry(ctx.personId, { kind: 'target', data: { title: s(a.title), deadline: s(a.deadline) } }); return r.entries[entryCount(r) - 1] }
    },
    {
      name: 'add_card_try', title: 'Record a try', tier: 'write',
      description: 'Record an attempt, its outcome and whether it worked (shortcut of add_card_entry).',
      input: { type: 'object', properties: { title: { type: 'string', maxLength: 500 }, result: { type: 'string', maxLength: 2000 }, success: { type: 'boolean' } }, required: ['title'] },
      run: async (a, ctx) => { const r = await d.people.addEntry(ctx.personId, { kind: 'try', data: { title: s(a.title), result: s(a.result), ...(typeof a.success === 'boolean' ? { success: a.success } : {}) } }); return r.entries[entryCount(r) - 1] }
    },
    {
      name: 'log_card_checkin', title: 'Log today’s check-in', tier: 'write',
      description: 'Log the daily check-in note, advancing the streak.',
      input: { type: 'object', properties: { note: { type: 'string', maxLength: 4000 } }, required: ['note'] },
      run: async (a, ctx) => { const r = await d.people.addEntry(ctx.personId, { kind: 'checkin', data: { note: s(a.note) } }); return r.entries[entryCount(r) - 1] }
    },
    {
      name: 'get_card_chat_history', title: 'Read the card chat', tier: 'read',
      description: 'The recent agent chat turns stored on the card, oldest first.',
      input: { type: 'object', properties: { limit: { type: 'integer', minimum: 1, maximum: 200 } } },
      run: async (a, ctx) => (await d.people.get(ctx.personId)).entries.filter(isChat).slice(-(typeof a.limit === 'number' ? a.limit : 20))
    },
    {
      name: 'send_card_chat', title: 'Post to the card chat', tier: 'write',
      description: 'Post a message into the card chat thread, signed with the agent name.',
      input: { type: 'object', properties: { message: { type: 'string', maxLength: 4000 }, sender: { type: 'string', maxLength: 40 } }, required: ['message'] },
      run: async (a, ctx) => {
        const sender = s(a.sender) || ctx.caller.replace(/^mcp:/, '') || 'agent'
        const r = await d.people.addEntry(ctx.personId, { kind: 'checkin', data: { note: `[Chat: ${sender}] ${s(a.message)}`, channel: CHAT_CHANNEL, sender } })
        return r.entries[entryCount(r) - 1]
      }
    }
  ]
}
