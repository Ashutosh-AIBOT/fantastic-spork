/** Xomni Workspace: things agents (and the owner) make inside the app. An item is text only: a note, report, newspaper, tool page or data file. */
export const ITEM_KINDS = ['note', 'report', 'newspaper', 'tool', 'data'] as const
export const ITEM_FORMATS = ['md', 'html', 'json'] as const
export type ItemKind = (typeof ITEM_KINDS)[number]
export type ItemFormat = (typeof ITEM_FORMATS)[number]
export const MAX_BODY = 200_000
export const MAX_ITEMS = 100
export interface WorkItem { id: string; kind: ItemKind; title: string; icon: string; format: ItemFormat; body: string; createdBy: string; createdAt: number; updatedAt: number; pinTo: string[] }
export type WorkItemMeta = Omit<WorkItem, 'body'> & { bytes: number }

const text = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '')
export const slugId = (title: string): string => `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'item'}-${Math.random().toString(36).slice(2, 6)}`
const DEFAULT_ICON: Record<ItemKind, string> = { note: '📝', report: '📊', newspaper: '📰', tool: '🧰', data: '🗃️' }

/** A new or updated item from untrusted input (an agent's call): only the fields given change. `pinTo` is `['all']` or card ids. */
export function cleanItem(raw: unknown, prev: WorkItem | null, now: number, by: string): { ok: true; item: WorkItem } | { ok: false; error: string } {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const kind = ITEM_KINDS.find((k) => k === r.kind) ?? prev?.kind
  if (!kind) return { ok: false, error: `kind must be one of: ${ITEM_KINDS.join(', ')}.` }
  const format = ITEM_FORMATS.find((f) => f === r.format) ?? prev?.format ?? (kind === 'data' ? 'json' : kind === 'note' ? 'md' : 'html')
  const title = text(r.title, 80) || prev?.title || ''
  if (!title) return { ok: false, error: 'Give the item a short title.' }
  const body = typeof r.body === 'string' ? r.body : prev?.body ?? ''
  if (body.length > MAX_BODY) return { ok: false, error: `The body is ${body.length} characters; the limit is ${MAX_BODY}.` }
  if (format === 'json') { try { JSON.parse(body || 'null') } catch { return { ok: false, error: 'format json needs a body that is valid JSON.' } } }
  const pin = Array.isArray(r.pinTo) ? (r.pinTo as unknown[]).filter((x): x is string => typeof x === 'string' && x.length <= 120).slice(0, 20) : prev?.pinTo ?? []
  return { ok: true, item: { id: prev?.id ?? (text(r.id, 60).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || slugId(title)), kind, title, icon: text(r.icon, 4) || prev?.icon || DEFAULT_ICON[kind], format, body, createdBy: prev?.createdBy ?? (by.slice(0, 40) || 'agent'), createdAt: prev?.createdAt ?? now, updatedAt: now, pinTo: pin } }
}
export const metaOf = (i: WorkItem): WorkItemMeta => { const { body, ...m } = i; return { ...m, bytes: body.length } }
/** Does this card show the item in its sidebar? */
export const shownOn = (i: Pick<WorkItem, 'pinTo'>, cardId: string): boolean => i.pinTo.includes('all') || i.pinTo.includes(cardId)

/** The app values an item may read (read-only). The frame asks for them by name; nothing else is reachable. */
export const BINDINGS: ReadonlyArray<readonly [string, string]> = [
  ['date.today', 'Today as YYYY-MM-DD'], ['card.label', 'Name of the card on screen'],
  ['goal.headline', 'The life goal'], ['goal.overall', 'Overall progress, percent'],
  ['goal.stage.N.target', 'Target of stage N (1-5)'], ['goal.stage.N.status', 'Status of stage N'], ['goal.stage.N.pct', 'Percent of stage N'],
  ['work.tasks', "Today's tasks: [{title, status}]"], ['work.done', 'Tasks done today'], ['work.open', 'Tasks still open'], ['work.missed', 'Tasks missed'], ['work.scrapes', 'Scrapes logged today'],
  ['jobs.top', 'Best 5 jobs today: [{title, org, score, url}]'], ['jobs.today', 'Jobs posted today'], ['leads.top', 'Best 5 leads today: [{title, org, score, url}]'], ['leads.today', 'Leads posted today']
]
export type BindingData = Record<string, unknown>
/** The value of one binding from the loaded app data, or null when it is not an allowed name. */
export function resolveBinding(key: string, data: BindingData): unknown {
  const m = /^goal\.stage\.([1-5])\.(target|status|pct)$/.exec(key)
  const name = m ? `goal.stage.N.${m[2]}` : key
  if (!BINDINGS.some(([k]) => k === name)) return null
  return data[key] ?? null
}
