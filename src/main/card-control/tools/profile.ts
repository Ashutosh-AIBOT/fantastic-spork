import type { EntryKind, PersonEntry } from '../../../shared/ipc-contract'
import type { CardControlDeps } from '../deps'
import type { CardTool } from '../types'
import { GOAL_HEADLINE, GOAL_LINES, checkValue, profileFields, stageKey } from '../../../shared/profile-schema'
import { STAGE_STATUS } from '../../../shared/person-home'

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
      description: 'Save one answer of the card. The key must be a real field: call list_profile_fields for the keys (e.g. `about.one-line-status`, `stage.2.target`, `goal.headline`). An empty value clears it. To save several answers at once use set_profile_fields.',
      input: { type: 'object', properties: { key: { type: 'string', maxLength: 120 }, value: { type: 'string', maxLength: 4000 } }, required: ['key'] },
      run: async (a, ctx) => { const bad = checkValue(s(a.key), s(a.value)); if (bad) throw new Error(bad); return (await d.people.setValue(ctx.personId, s(a.key), s(a.value))).values }
    },
    {
      name: 'update_profile_stage', title: 'Update one of the 5 stages', tier: 'write',
      description: 'Change stage 1–5 of the "5 Stages to Top 1": its target text, unit, due date and/or status (Not started, On track, Behind, Done). `done: true` sets the status to Done. Only the fields you pass change.',
      input: { type: 'object', properties: { stage: { type: 'integer', minimum: 1, maximum: 5 }, target: { type: 'string', maxLength: 2000 }, unit: { type: 'string', maxLength: 60 }, due: { type: 'string', maxLength: 60 }, status: { type: 'string', enum: STAGE_STATUS }, done: { type: 'boolean' } }, required: ['stage'] },
      run: async (a, ctx) => {
        const n = Number(a.stage); const set = async (k: string, v: string): Promise<void> => { await d.people.setValue(ctx.personId, k, v) }
        if (a.target !== undefined) await set(stageKey(n, 'Target'), s(a.target))
        if (a.unit !== undefined) await set(stageKey(n, 'Unit'), s(a.unit))
        if (a.due !== undefined) await set(stageKey(n, 'Due'), s(a.due))
        if (a.status !== undefined) await set(stageKey(n, 'Status'), s(a.status))
        else if (a.done === true) await set(stageKey(n, 'Status'), 'Done')
        else if (a.done === false && (await d.people.get(ctx.personId)).values[stageKey(n, 'Status')] === 'Done') await set(stageKey(n, 'Status'), 'On track')
        const v = (await d.people.get(ctx.personId)).values
        return { stage: n, target: v[stageKey(n, 'Target')] ?? '', unit: v[stageKey(n, 'Unit')] ?? '', due: v[stageKey(n, 'Due')] ?? '', status: v[stageKey(n, 'Status')] || 'Not started' }
      }
    },
    {
      name: 'list_profile_fields', title: 'List every answer of the card', tier: 'read',
      description: 'Every answer the card has, with its exact key, label, page, kind (text, long, number, select with options) and current value: About me, Home, School, College, the ways to earn, More ways, Money and risks, the 5 stages and the life goal. Use these keys with set_profile_fields. Filter by `page` (e.g. about, money, stage, goal) and/or `onlyEmpty`.',
      input: { type: 'object', properties: { page: { type: 'string', maxLength: 40 }, onlyEmpty: { type: 'boolean' } } },
      run: async (a, ctx) => {
        const v = (await d.people.get(ctx.personId)).values
        return profileFields().filter((f) => (!a.page || f.page === a.page) && (!a.onlyEmpty || !v[f.key])).map((f) => ({ ...f, value: v[f.key] ?? '' }))
      }
    },
    {
      name: 'set_profile_fields', title: 'Set several answers at once', tier: 'write',
      description: 'Save many answers in one call. `fields` maps a key from list_profile_fields to its value (an empty string clears it). Every key is checked (unknown key, select option, number); the valid ones are saved, the others come back in `rejected` with the reason. `applied` lists the previous values so a change can be put back.',
      input: { type: 'object', properties: { fields: { type: 'object' } }, required: ['fields'] },
      run: async (a, ctx) => {
        const applied: Array<{ key: string; previous: string; value: string }> = []; const rejected: Array<{ key: string; reason: string }> = []
        const entries = Object.entries((a.fields && typeof a.fields === 'object' ? a.fields : {}) as Record<string, unknown>).slice(0, 60)
        const before = { ...(await d.people.get(ctx.personId)).values } // a copy: the store may hand out its live object
        for (const [key, raw] of entries) {
          const value = typeof raw === 'string' ? raw : typeof raw === 'number' || typeof raw === 'boolean' ? String(raw) : null
          if (value === null) { rejected.push({ key, reason: 'The value must be text, a number or true/false.' }); continue }
          if (value.length > 4000) { rejected.push({ key, reason: 'The value is longer than 4000 characters.' }); continue }
          const bad = checkValue(key, value)
          if (bad) { rejected.push({ key, reason: bad }); continue }
          await d.people.setValue(ctx.personId, key, value); applied.push({ key, previous: before[key] ?? '', value })
        }
        return { applied, rejected }
      }
    },
    {
      name: 'set_life_goal', title: 'Set the life goal', tier: 'write',
      description: 'Write the life goal shown on the card and given to every agent: one headline and optional lines under it. Pass `reset: true` (no headline) to go back to the default goal.',
      input: { type: 'object', properties: { headline: { type: 'string', maxLength: 600 }, lines: { type: 'array', items: { type: 'string' }, maxItems: 10 }, reset: { type: 'boolean' } } },
      run: async (a, ctx) => {
        if (a.reset === true) { await d.people.setValue(ctx.personId, GOAL_HEADLINE, ''); await d.people.setValue(ctx.personId, GOAL_LINES, ''); return { headline: '(default goal)', lines: [] } }
        const headline = s(a.headline).trim()
        if (!headline) throw new Error('Give a headline, or pass reset: true to go back to the default goal.')
        const lines = Array.isArray(a.lines) ? (a.lines as unknown[]).filter((x): x is string => typeof x === 'string').map((x) => x.trim()).filter(Boolean).slice(0, 10) : []
        await d.people.setValue(ctx.personId, GOAL_HEADLINE, headline); await d.people.setValue(ctx.personId, GOAL_LINES, lines.join('\n'))
        return { headline, lines }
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
