import type { ActivityKind } from '../../../shared/card-activity'
import { profileHomeCardId } from '../../../shared/profile-home'
import { personCards, resolvePersonSlug } from '../../../shared/person-cards'
import type { CardControlDeps } from '../deps'
import type { CardTool } from '../types'

const KINDS: readonly ActivityKind[] = ['click', 'dblclick', 'contextmenu', 'key', 'edit', 'dwell', 'open', 'close', 'agent', 'log']
const LAPTOP_OWNER = 'ashutosh'

/** The card ids a person may read activity of: their Profile Home, their project cards, and (laptop owner) the shared L1–L10 cards. */
async function readableCards(d: CardControlDeps, personId: string): Promise<(id: string) => boolean> {
  const slug = resolvePersonSlug(personId)
  const own = new Set([profileHomeCardId(slug), ...personCards(await d.projects.list(), personId).map((p) => p.id)])
  return (id) => own.has(id) || id.startsWith(`vp-${slug}-`) || (slug === LAPTOP_OWNER && (/^L([1-9]|10):/.test(id) || id === 'app'))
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
    }
  ]
}
