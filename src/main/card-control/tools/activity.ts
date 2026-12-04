import type { ActivityKind } from '../../../shared/card-activity'
import type { CardLevelId } from '../../../shared/card-levels'
import { personCards, resolveOwnerSlug, resolvePersonSlug, resolveProfileHomeCardId } from '../../../shared/person-cards'
import { readCombined } from '../../card-activity'
import type { CardControlDeps } from '../deps'
import type { CardTool } from '../types'

const KINDS: readonly ActivityKind[] = ['click', 'dblclick', 'contextmenu', 'key', 'edit', 'dwell', 'open', 'close', 'agent', 'log']
const LEVELS: readonly (CardLevelId | 'app')[] = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10', 'L11', 'L12', 'app']

/** The card ids a person may read activity of: their Profile Home, their project cards, and (laptop owner) the shared L1–L10 cards. */
async function readableCards(d: CardControlDeps, personId: string): Promise<(id: string) => boolean> {
  const [allProjects, people] = await Promise.all([d.projects.list(), d.listPeople?.().catch(() => []) ?? []])
  const slug = resolvePersonSlug(personId, people)
  const ownerSlug = resolveOwnerSlug(people)
  const own = new Set([resolveProfileHomeCardId(personId, allProjects, people), ...personCards(allProjects, personId, undefined, people).map((p) => p.id)])
  return (id) => own.has(id) || id.startsWith(`vp-${slug}-`) || (slug === ownerSlug && (/^L([1-9]|10):/.test(id) || id === 'app'))
}

/** What the person did on each card, and what agents did there. */
export function activityTools(d: CardControlDeps): CardTool[] {
  return [
    {
      name: 'list_card_activity', title: 'Which cards have activity', tier: 'read',
      description: 'Cards of this profile with activity logs: days recorded, number of events, last activity.',
      input: { type: 'object', properties: {} },
      run: async (_a, ctx) => { const ok = await readableCards(d, ctx.personId); return (await d.activity.cards()).filter((c) => ok(c.cardId)) }
    },
    {
      name: 'read_card_activity', title: 'Read a card’s activity', tier: 'read',
      description: 'The activity of one card: clicks, double-clicks, cursor stops, shortcut keys, edited fields (never their values), opening/leaving, agent calls and log lines. Filter by day (YYYY-MM-DD) and kinds.',
      input: { type: 'object', properties: { cardId: { type: 'string', maxLength: 200 }, day: { type: 'string', maxLength: 10 }, kinds: { type: 'array', items: { type: 'string' }, maxItems: KINDS.length }, limit: { type: 'integer', minimum: 1, maximum: 2000 } }, required: ['cardId'] },
      run: async (a, ctx) => {
        const cardId = String(a.cardId)
        if (!(await readableCards(d, ctx.personId))(cardId)) throw new Error('No such card on this profile.')
        if (a.day !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(String(a.day))) throw new Error('day must be YYYY-MM-DD')
        const kinds = Array.isArray(a.kinds) ? (a.kinds as string[]).filter((k): k is ActivityKind => (KINDS as readonly string[]).includes(k)) : undefined
        return d.activity.read({ cardId, ...(a.day ? { day: String(a.day) } : {}), ...(kinds?.length ? { kinds } : {}), limit: typeof a.limit === 'number' ? a.limit : 300 })
      }
    },
    {
      name: 'read_activity_combined', title: 'Read combined activity', tier: 'read',
      description: 'Time-ordered activity across any combination of cards, levels (L1–L12, app), date range (from/to YYYY-MM-DD), and kinds, scoped strictly to this profile’s readable cards.',
      input: {
        type: 'object',
        properties: {
          cardIds: { type: 'array', items: { type: 'string' }, maxItems: 200 },
          levels: { type: 'array', items: { type: 'string' }, maxItems: LEVELS.length },
          from: { type: 'string', maxLength: 10 },
          to: { type: 'string', maxLength: 10 },
          kinds: { type: 'array', items: { type: 'string' }, maxItems: KINDS.length },
          limit: { type: 'integer', minimum: 1, maximum: 20000 }
        }
      },
      run: async (a, ctx) => {
        const ok = await readableCards(d, ctx.personId)
        const cardIds = Array.isArray(a.cardIds) ? a.cardIds.map(String) : undefined
        if (cardIds?.some((id) => !ok(id))) throw new Error('One or more requested cards are not on this profile.')
        if (a.from !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(String(a.from))) throw new Error('from must be YYYY-MM-DD')
        if (a.to !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(String(a.to))) throw new Error('to must be YYYY-MM-DD')
        const levels = Array.isArray(a.levels) ? (a.levels as string[]).filter((l): l is CardLevelId | 'app' => (LEVELS as readonly string[]).includes(l)) : undefined
        const kinds = Array.isArray(a.kinds) ? (a.kinds as string[]).filter((k): k is ActivityKind => (KINDS as readonly string[]).includes(k)) : undefined
        const targetIds = cardIds ?? (await d.activity.cards()).map((c) => c.cardId).filter(ok)
        if (!targetIds.length) return []
        const query = {
          cardIds: targetIds,
          ...(levels?.length ? { levels } : {}),
          ...(a.from ? { from: String(a.from) } : {}),
          ...(a.to ? { to: String(a.to) } : {}),
          ...(kinds?.length ? { kinds } : {}),
          limit: typeof a.limit === 'number' ? a.limit : 500
        }
        if (d.activity.readCombined) return d.activity.readCombined(query)
        if (d.activity.dir) return readCombined(d.activity.dir, query)
        return []
      }
    }
  ]
}
