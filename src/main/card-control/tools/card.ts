import { resolveProfileHomeCardId } from '../../../shared/person-cards'
import { isInScope, SCOPE_TABLE } from '../../../shared/card-scope'
import type { ActivityKind } from '../../../shared/card-activity'
import type { Cadence } from '../../../shared/schedules'
import type { CardControlDeps } from '../deps'
import type { CardTool, ToolContext } from '../types'

/**
 * P15 card pack: the tools every card of every level (L1–L12) gets over MCP. A session launched with `--card <id>`
 * may reach that card and the cards inside it — never a sibling, never a parent (above itself only names).
 */
type Seg = { level: string; id: string; name?: string }

/** The card a call works on: the session's card, or (a person session, which is how Hermes and OpenClaw are connected) the person's own Profile Home. */
async function session(d: CardControlDeps, ctx: ToolContext): Promise<NonNullable<ToolContext['card']>> {
  if (ctx.card) return ctx.card
  const [projects, people] = await Promise.all([
    d.projects.list().catch(() => []),
    d.listPeople?.().catch(() => []) ?? []
  ])
  const id = resolveProfileHomeCardId(ctx.personId, projects, people)
  return { id, level: 'L11', path: d.cards?.pathOf(id) ?? [{ level: 'L11', id, name: 'Profile Home' }] }
}

/** The target card's path, refused unless it is the session's card or below it. */
async function inScopePath(d: CardControlDeps, ctx: ToolContext, cardId: string | undefined): Promise<{ id: string; path: Seg[] }> {
  const me = await session(d, ctx)
  if (!cardId || cardId === me.id) return { id: me.id, path: me.path }
  const path = d.cards?.pathOf(cardId) ?? null
  if (!path || !isInScope(me.path, path)) throw new Error(`out_of_scope: ${cardId} is not inside ${me.id}`)
  return { id: cardId, path }
}

const KINDS: readonly ActivityKind[] = ['click', 'dblclick', 'contextmenu', 'key', 'edit', 'dwell', 'open', 'close', 'agent', 'log', 'error']

export function cardTools(d: CardControlDeps): CardTool[] {
  return [
    {
      name: 'get_card', title: 'This card', tier: 'read', cardPack: true,
      description: 'The card this session belongs to: id, level, name, its path from the top, and what it may reach.',
      input: { type: 'object', properties: {} },
      run: async (_a, ctx) => {
        const c = await session(d, ctx)
        return { id: c.id, level: c.level, name: c.path.at(-1)?.name ?? c.id, path: c.path.map((p) => `${p.level} ${p.name ?? p.id}`).join(' › '), scope: SCOPE_TABLE[c.level] }
      }
    },
    {
      name: 'list_cards_in_scope', title: 'Cards inside this card', tier: 'read', cardPack: true,
      description: 'Every card below this one that has a log (direct children first), with its level, last activity and event count.',
      input: { type: 'object', properties: { directOnly: { type: 'boolean', description: 'Only the direct children.' } } },
      run: async (a, ctx) => {
        const me = await session(d, ctx)
        const rows = d.activity.cards().flatMap((c) => {
          if (c.cardId === me.id) return []
          const path = d.cards?.pathOf(c.cardId)
          if (!path || !isInScope(me.path, path)) return []
          const depth = path.length - me.path.length
          if (a.directOnly === true && depth !== 1) return []
          return [{ id: c.cardId, level: path.at(-1)?.level, name: path.at(-1)?.name ?? c.cardId, depth, lastAt: c.lastAt, events: c.events }]
        })
        return rows.sort((x, y) => x.depth - y.depth || (y.lastAt ?? 0) - (x.lastAt ?? 0))
      }
    },
    {
      name: 'read_card_logs', title: 'Read card logs', tier: 'read', cardPack: true,
      description: 'The log of this card, or of a card inside it; includeChildren adds every card below that one. Newest last.',
      input: { type: 'object', properties: {
        cardId: { type: 'string', maxLength: 300, description: 'A card inside this one (default: this card).' },
        includeChildren: { type: 'boolean' },
        kinds: { type: 'array', items: { type: 'string' }, maxItems: 11 },
        limit: { type: 'integer', minimum: 1, maximum: 2000 }
      } },
      run: async (a, ctx) => {
        const t = await inScopePath(d, ctx, a.cardId as string | undefined)
        const kinds = Array.isArray(a.kinds) ? (a.kinds as string[]).filter((k): k is ActivityKind => (KINDS as readonly string[]).includes(k)) : undefined
        const limit = typeof a.limit === 'number' ? a.limit : 200
        if (a.includeChildren === true) {
          if (!d.activity.readCombined) throw new Error('combined logs are not available')
          return d.activity.readCombined({ scope: t.path.map((p) => ({ level: p.level as never, id: p.id })), kinds, limit })
        }
        return d.activity.read({ cardId: t.id, kinds, limit })
      }
    },
    {
      name: 'list_card_schedules', title: 'Schedules & checks', tier: 'read', cardPack: true,
      description: 'The person’s schedules on this card (and, with includeChildren, the cards inside it) and the jobs the app runs by itself.',
      input: { type: 'object', properties: { cardId: { type: 'string', maxLength: 300 }, includeChildren: { type: 'boolean' } } },
      run: async (a, ctx) => {
        const t = await inScopePath(d, ctx, a.cardId as string | undefined)
        if (!d.cards) throw new Error('schedules are not available')
        return { user: d.cards.schedules({ cardId: t.id, path: t.path as never, includeChildren: a.includeChildren === true }), system: d.cards.systemJobs() }
      }
    },
    {
      name: 'add_card_check', title: 'Add a check', tier: 'write', cardPack: true,
      description: 'Adds a reminder/check on this card or a card inside it: daily or weekly at HH:MM, or once at an ISO date. It shows in Schedules & checks and fires as a notification.',
      input: { type: 'object', required: ['title', 'type'], properties: {
        cardId: { type: 'string', maxLength: 300 }, title: { type: 'string', maxLength: 140 }, note: { type: 'string', maxLength: 500 },
        type: { type: 'string', enum: ['daily', 'weekly', 'once'] }, time: { type: 'string', maxLength: 5 },
        day: { type: 'integer', minimum: 0, maximum: 6 }, at: { type: 'string', maxLength: 40 }
      } },
      run: async (a, ctx) => {
        const t = await inScopePath(d, ctx, a.cardId as string | undefined)
        if (!d.cards) throw new Error('schedules are not available')
        const cadence: Cadence = a.type === 'once' ? { type: 'once', at: String(a.at ?? '') } : a.type === 'weekly' ? { type: 'weekly', day: Number(a.day ?? 1), time: String(a.time ?? '') } : { type: 'daily', time: String(a.time ?? '') }
        return d.cards.addSchedule({ cardId: t.id, cardPath: t.path as never, title: String(a.title), note: a.note as string | undefined, cadence })
      }
    },
    {
      name: 'set_card_check_enabled', title: 'Pause or resume a check', tier: 'write', cardPack: true,
      description: 'Pause or resume one of this card\'s own schedules/checks (id from list_card_schedules). Nothing is deleted.',
      input: { type: 'object', required: ['id', 'enabled'], properties: { id: { type: 'string', maxLength: 80 }, enabled: { type: 'boolean' }, cardId: { type: 'string', maxLength: 300 } } },
      run: async (a, ctx) => {
        const t = await inScopePath(d, ctx, a.cardId as string | undefined)
        if (!d.cards?.setScheduleEnabled) throw new Error('schedules are not available')
        return d.cards.setScheduleEnabled(t.id, String(a.id), a.enabled === true)
      }
    }
  ]
}
