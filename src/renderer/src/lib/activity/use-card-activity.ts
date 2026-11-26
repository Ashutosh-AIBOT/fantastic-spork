import { useEffect, useRef } from 'react'
import { startActivityCapture, type CardContext } from './capture'
import { cardContextOf, type ViewState } from './card-context'

let current: CardContext = { cardId: 'app', level: 'app', label: 'App' }
let capture: ReturnType<typeof startActivityCapture> | null = null

/** Starts the one activity capture of this window (idempotent) and returns its `record` for app-level events. */
export function ensureActivityCapture(): ReturnType<typeof startActivityCapture> | null {
  const send = window.api?.collections?.activityAppend
  if (capture || typeof send !== 'function' || typeof document === 'undefined') return capture
  capture = startActivityCapture({ send: (batch) => { void send(batch) }, context: () => current })
  return capture
}

/** Keeps the activity log pointed at the card on screen, and logs opening and leaving each card. */
export function useCardActivity(view: ViewState): CardContext {
  const ctx = cardContextOf(view)
  const prev = useRef<CardContext | null>(null)
  const pathKey = ctx.path?.map((s) => s.id).join('/') ?? ''
  useEffect(() => {
    const cap = ensureActivityCapture()
    const was = prev.current
    if (was && was.cardId === ctx.cardId) {
      current = ctx
      return
    }
    if (was && was.cardId !== 'app') {
      cap?.record({
        kind: 'close',
        cardId: was.cardId,
        level: was.level,
        path: was.path,
        source: { layer: 'ui', method: 'navigation' },
        outcome: 'ok',
        detail: was.label
      })
    }
    current = ctx
    prev.current = ctx
    if (ctx.cardId !== 'app') {
      cap?.record({
        kind: 'open',
        cardId: ctx.cardId,
        level: ctx.level,
        path: ctx.path,
        source: { layer: 'ui', method: 'navigation' },
        outcome: 'ok',
        detail: ctx.label
      })
    }
  }, [ctx.cardId, ctx.level, ctx.label, pathKey])
  return ctx
}
