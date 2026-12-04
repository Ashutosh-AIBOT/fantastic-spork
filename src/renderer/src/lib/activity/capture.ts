import type { ActivityEvent, ActivityPathSegment, ActivityTarget } from '../../../../shared/card-activity'

/** Which card the person is in right now (set by `useCardActivity`). */
export interface CardContext {
  cardId: string
  level: ActivityEvent['level']
  label: string
  path?: ActivityPathSegment[]
  cardType?: string
}

export interface CaptureOptions {
  send: (batch: ActivityEvent[]) => void
  context: () => CardContext
  now?: () => number
  /** How long the cursor must rest to count as a stop. */
  dwellMs?: number
  flushMs?: number
  maxBatch?: number
  root?: Document
  win?: Window
}

const SECRET_FIELD = /pass|token|secret|key|otp|pin|cvv|card.?num/i
const SECRET_VALUE = /\b(?:gh[pousr]_[A-Za-z0-9_]+|github_pat_[A-Za-z0-9_]+|hf_[A-Za-z0-9]+|xox[a-zA-Z]-[A-Za-z0-9-]+|nvapi-[A-Za-z0-9_-]+|sk-[A-Za-z0-9_-]{12,})\b/g
const BEARER_RE = /\bBearer\s+[A-Za-z0-9._~+/=-]+/gi
const HOME_RE = /(?:\/(?:home|Users)\/[^/\s:)"']+|C:\\Users\\[^\\\s:)"']+)/g

export function maskSecretText(text: string): string {
  return text
    .replace(SECRET_VALUE, '***')
    .replace(BEARER_RE, 'Bearer ***')
    .replace(HOME_RE, '~')
}

export function formatErrorStack(stack?: string): string | undefined {
  if (!stack) return undefined
  const lines = stack
    .split(/\r?\n/)
    .map((l) => maskSecretText(l).trimEnd())
    .filter(Boolean)
    .slice(0, 8)
  return lines.length > 0 ? lines.join('\n') : undefined
}

const isEditable = (el: Element | null): boolean => !!el && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || (el as HTMLElement).isContentEditable)

/** Names the control acted on: test id, role, label, a little visible text. Field contents are never read. */
export function describe(el: Element | null): ActivityTarget {
  const out: ActivityTarget = {}
  let cur: Element | null = el
  for (let depth = 0; cur && depth < 5; depth++, cur = cur.parentElement) {
    out.testId ??= cur.getAttribute('data-testid') ?? undefined
    out.role ??= cur.getAttribute('role') ?? undefined
    out.label ??= cur.getAttribute('aria-label') ?? cur.getAttribute('title') ?? undefined
    if (out.testId && out.label) break
  }
  if (el) {
    out.tag = el.tagName.toLowerCase()
    const field = isEditable(el) ? (el as HTMLInputElement) : null
    if (field) { const name = field.name || field.id || field.getAttribute('placeholder') || ''; if (name && !SECRET_FIELD.test(`${name} ${field.type}`)) out.label ??= name.slice(0, 80) }
    else { const text = (el as HTMLElement).innerText ?? el.textContent ?? ''; const t = text.replace(/\s+/g, ' ').trim(); if (t) out.text = t.slice(0, 60) }
  }
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v)) as ActivityTarget
}

/** The card an element belongs to: a `data-card-id` ancestor wins over the current card. */
function cardOf(el: Element | null, ctx: CardContext): Pick<ActivityEvent, 'cardId' | 'level' | 'path'> {
  const tagged = el?.closest?.('[data-card-id]')
  const level = (tagged?.getAttribute('data-card-level') as ActivityEvent['level'] | null) || ctx.level
  if (!tagged) return { cardId: ctx.cardId, level: ctx.level, path: ctx.path }
  const cardId = tagged.getAttribute('data-card-id')!
  const path = ctx.cardId === cardId
    ? ctx.path
    : level !== 'app'
      ? [...(ctx.path ?? []), { level, id: cardId }]
      : ctx.path
  return { cardId, level, path }
}

const shortcut = (e: KeyboardEvent): string | null => {
  const mods = [e.ctrlKey && 'Ctrl', e.metaKey && 'Meta', e.altKey && 'Alt'].filter(Boolean) as string[]
  if (mods.length && e.key.length === 1) return [...mods, e.shiftKey && 'Shift', e.key.toUpperCase()].filter(Boolean).join('+')
  if (['Escape', 'Enter', 'Tab', 'Delete', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'].includes(e.key)) return [...mods, e.key].join('+')
  return null
}

/**
 * Records clicks, double-clicks, right-clicks, shortcut keys, field edits (which field, never the value),
 * cursor stops, and window errors/rejections, attributed to the card they happened in.
 */
export function startActivityCapture(o: CaptureOptions): { stop: () => void; record: (e: Omit<ActivityEvent, 't'>) => void; flush: () => void } {
  const doc = o.root ?? document
  const win = o.win ?? (typeof window !== 'undefined' ? window : undefined)
  const now = o.now ?? Date.now
  let queue: ActivityEvent[] = []
  let timer: ReturnType<typeof setTimeout> | null = null
  const flush = (): void => {
    if (timer) { clearTimeout(timer); timer = null }
    if (!queue.length) return
    const batch = queue; queue = []
    try { o.send(batch) } catch { /* logging must never break the app */ }
  }
  const push = (e: Omit<ActivityEvent, 't'>): void => {
    const ctx = o.context()
    queue.push({ t: now(), path: ctx.path, ...e })
    if (queue.length >= (o.maxBatch ?? 50)) flush()
    else timer ??= setTimeout(flush, o.flushMs ?? 2000)
  }
  const pointer = (kind: 'click' | 'dblclick' | 'contextmenu') => (ev: Event): void => {
    const m = ev as MouseEvent; const el = ev.target instanceof Element ? ev.target : null
    push({ kind, ...cardOf(el, o.context()), source: { layer: 'ui', method: `dom.${kind}` }, outcome: 'ok', target: describe(el), x: Math.round(m.clientX), y: Math.round(m.clientY) })
  }
  const onKey = (ev: Event): void => {
    const k = ev as KeyboardEvent; const el = k.target instanceof Element ? k.target : null
    const key = shortcut(k)
    if (!key || (isEditable(el) && !(k.ctrlKey || k.metaKey || k.altKey) && key !== 'Escape')) return
    push({ kind: 'key', ...cardOf(el, o.context()), source: { layer: 'ui', method: 'dom.keydown' }, outcome: 'ok', target: describe(el), key })
  }
  const onChange = (ev: Event): void => {
    const el = ev.target instanceof Element ? ev.target : null
    if (isEditable(el)) push({ kind: 'edit', ...cardOf(el, o.context()), source: { layer: 'ui', method: 'dom.change' }, outcome: 'ok', target: describe(el) })
  }
  let dwellTimer: ReturnType<typeof setTimeout> | null = null
  let lastDwellEl: Element | null = null
  const onMove = (ev: Event): void => {
    const m = ev as MouseEvent; const el = ev.target instanceof Element ? ev.target : null
    if (dwellTimer) clearTimeout(dwellTimer)
    dwellTimer = setTimeout(() => {
      if (el === lastDwellEl) return
      lastDwellEl = el
      push({ kind: 'dwell', ...cardOf(el, o.context()), source: { layer: 'ui', method: 'dom.dwell' }, outcome: 'ok', target: describe(el), x: Math.round(m.clientX), y: Math.round(m.clientY) })
    }, o.dwellMs ?? 800)
  }
  const onWinError = (ev: Event): void => {
    const e = ev as ErrorEvent
    const err = e.error instanceof Error ? e.error : null
    const message = maskSecretText(err?.message || e.message || 'Uncaught window error')
    const ctx = o.context()
    push({
      kind: 'error',
      cardId: ctx.cardId,
      level: ctx.level,
      path: ctx.path,
      source: { layer: 'ui', method: 'window.onerror' },
      outcome: 'error',
      error: { name: err?.name || 'Error', message, stack: formatErrorStack(err?.stack) },
      detail: message.slice(0, 200)
    })
  }
  const onRejection = (ev: Event): void => {
    const e = ev as PromiseRejectionEvent
    const reason = e.reason
    const err = reason instanceof Error ? reason : null
    const rawMsg = err?.message || (typeof reason === 'string' ? reason : 'Unhandled promise rejection')
    const message = maskSecretText(rawMsg)
    const ctx = o.context()
    push({
      kind: 'error',
      cardId: ctx.cardId,
      level: ctx.level,
      path: ctx.path,
      source: { layer: 'ui', method: 'window.unhandledrejection' },
      outcome: 'error',
      error: { name: err?.name || 'UnhandledRejection', message, stack: formatErrorStack(err?.stack) },
      detail: message.slice(0, 200)
    })
  }
  const handlers: Array<[string, (e: Event) => void]> = [['click', pointer('click')], ['dblclick', pointer('dblclick')], ['contextmenu', pointer('contextmenu')], ['keydown', onKey], ['change', onChange], ['pointermove', onMove]]
  for (const [n, h] of handlers) doc.addEventListener(n, h, { capture: true, passive: true })
  win?.addEventListener?.('error', onWinError)
  win?.addEventListener?.('unhandledrejection', onRejection)
  const onHide = (): void => flush()
  doc.addEventListener('visibilitychange', onHide)
  return {
    stop: () => {
      for (const [n, h] of handlers) doc.removeEventListener(n, h, { capture: true })
      win?.removeEventListener?.('error', onWinError)
      win?.removeEventListener?.('unhandledrejection', onRejection)
      doc.removeEventListener('visibilitychange', onHide)
      if (dwellTimer) clearTimeout(dwellTimer)
      flush()
    },
    record: push,
    flush
  }
}
