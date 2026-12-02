import { appMemPalace } from '../../mempalace-bridge/ipc'
import { deriveRoom, deriveWing } from '../../mempalace-bridge/wings'
import type { CardControlDeps } from '../deps'
import type { CardTool } from '../types'

/**
 * Verbatim cross-session conversation & decision memory (MemPalace bridge).
 * `wing` is ALWAYS derived strictly from `ToolContext` (`<personId>:<cardId>` or `<personId>:home`),
 * never from tool arguments, so cards can never read or write another card's or person's wing.
 */
export function memoryTools(d: CardControlDeps): CardTool[] {
  const bridge = () => d.memory ?? appMemPalace()

  return [
    {
      name: 'memory_recall',
      title: 'Recall scoped session memory',
      tier: 'read',
      cardPack: true,
      description: 'Recalls verbatim decisions and conversation notes from this card’s own isolated memory wing.',
      input: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Keywords or question to recall from this card’s wing', maxLength: 500 },
          room: { type: 'string', description: 'Optional room within this wing (e.g. decisions, session, general)', maxLength: 80 },
          limit: { type: 'integer', description: 'Maximum entries to return (1–50)', minimum: 1, maximum: 50 }
        },
        required: ['query']
      },
      run: async (args, ctx) => {
        const mem = bridge()
        if (!mem) throw new Error('Memory bridge is not initialized.')
        const wing = deriveWing(ctx)
        const room = typeof args.room === 'string' && args.room.trim() ? deriveRoom(args.room) : undefined
        const limit = typeof args.limit === 'number' ? args.limit : undefined
        return mem.recall({ wing, query: String(args.query ?? ''), room, limit })
      }
    },
    {
      name: 'memory_remember',
      title: 'Save verbatim session memory',
      tier: 'write',
      cardPack: true,
      description: 'Saves a verbatim decision, note, or milestone into this card’s own isolated memory wing.',
      input: {
        type: 'object',
        properties: {
          content: { type: 'string', description: 'Verbatim decision or note to remember', maxLength: 8000 },
          room: { type: 'string', description: 'Optional room within this wing (defaults to general)', maxLength: 80 },
          tags: { type: 'array', description: 'Optional short tags', items: { type: 'string' }, maxItems: 20 }
        },
        required: ['content']
      },
      run: async (args, ctx) => {
        const mem = bridge()
        if (!mem) throw new Error('Memory bridge is not initialized.')
        const wing = deriveWing(ctx)
        const room = deriveRoom(typeof args.room === 'string' ? args.room : undefined)
        const tags = Array.isArray(args.tags) ? args.tags.map(String) : undefined
        return mem.remember({ wing, room, content: String(args.content ?? ''), tags })
      }
    }
  ]
}
