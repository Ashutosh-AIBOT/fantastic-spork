import { useEffect, useRef, useState } from 'react'

const KEY = 'cosmic:mascot-pos'
const CLICK_SLOP = 5
const TAP_WINDOW_MS = 320

export interface MascotPos { left: number; top: number }

const readPos = (): MascotPos | null => {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as MascotPos | null; return v && Number.isFinite(v.left) && Number.isFinite(v.top) ? v : null } catch { return null }
}

const clampTo = (left: number, top: number, boundsW: number, boundsH: number, size: number): MascotPos => ({
  left: Math.min(Math.max(0, left), Math.max(0, boundsW - size)),
  top: Math.min(Math.max(0, top), Math.max(0, boundsH - size))
})

export interface UseMascotDrag {
  pos: MascotPos | null
  dragging: boolean
  onPointerDown: (e: React.PointerEvent) => void
  /** Moves it immediately (used while "carrying" it, following the pointer with no button held). Writes straight to the DOM — no React re-render per move — so it tracks the pointer with zero lag; call `persistPos` once to save the final spot. */
  placeAt: (left: number, top: number) => void
  /** Clamps to the card's own screen area and saves the current spot (call once carry-mode ends). */
  persistPos: () => void
}

/**
 * Lets the mascot bubble be moved anywhere within its card's own screen area (never the button —
 * `mascotRef` must point at the outer positioned `.card-mascot` element, since its *parent* is the
 * card's actual screen bounds). The spot is remembered (shared across every card, since it is one
 * mascot following the owner around).
 *
 * Movement writes directly to the DOM element's style during the move (no React re-render per
 * pointer event, so it tracks the cursor with no jank); a React state update only happens once,
 * on release, to persist the final spot and clamp it to the card's bounds.
 *
 * A tap with no movement is counted and reported, after a short window, as 1 / 2 / 3+ clicks via
 * `onTap`, so a single click can mean something different from a double- or triple-click.
 */
export function useMascotDrag(mascotRef: React.RefObject<HTMLElement | null>, size: number, onTap: (clickCount: number) => void): UseMascotDrag {
  const [pos, setPos] = useState<MascotPos | null>(() => readPos())
  const [dragging, setDragging] = useState(false)
  const clickCount = useRef(0)
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const bounds = (): { w: number; h: number } | null => {
    const c = mascotRef.current?.parentElement
    return c ? { w: c.clientWidth, h: c.clientHeight } : null
  }

  const writeDom = (left: number, top: number): void => {
    const el = mascotRef.current
    if (!el) return
    el.style.left = `${left}px`
    el.style.top = `${top}px`
    el.style.right = 'auto'
    el.style.bottom = 'auto'
  }

  useEffect(() => {
    const clamp = (): void => {
      const b = bounds()
      if (!b) return
      setPos((cur) => {
        if (!cur) return cur
        const next = clampTo(cur.left, cur.top, b.w, b.h, size)
        return next.left === cur.left && next.top === cur.top ? cur : next
      })
    }
    window.addEventListener('resize', clamp)
    return () => window.removeEventListener('resize', clamp)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size])

  useEffect(() => { if (pos) writeDom(pos.left, pos.top) }, [pos])

  const registerTap = (): void => {
    clickCount.current += 1
    if (tapTimer.current) clearTimeout(tapTimer.current)
    tapTimer.current = setTimeout(() => { onTap(clickCount.current); clickCount.current = 0 }, TAP_WINDOW_MS)
  }

  const commit = (next: MascotPos): void => {
    setPos(next)
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* convenience */ }
  }

  /** Reads the *actual* on-screen spot from the DOM (placeAt/writeDom write there directly, bypassing React state while moving) and commits that as the real position. */
  const persistPos = (): void => {
    const el = mascotRef.current
    if (!el) return
    const left = parseFloat(el.style.left || '0') || 0
    const top = parseFloat(el.style.top || '0') || 0
    const b = bounds()
    commit(b ? clampTo(left, top, b.w, b.h, size) : { left, top })
  }

  const onPointerDown = (e: React.PointerEvent): void => {
    const b = bounds()
    if (!b || e.button !== 0) return
    const startX = e.clientX
    const startY = e.clientY
    const startLeft = pos?.left ?? b.w - size - 18
    const startTop = pos?.top ?? b.h - size - 18
    const moved = { current: false }
    const onMove = (ev: PointerEvent): void => {
      const dx = ev.clientX - startX
      const dy = ev.clientY - startY
      if (!moved.current && Math.hypot(dx, dy) > CLICK_SLOP) { moved.current = true; setDragging(true) }
      if (!moved.current) return
      const next = clampTo(startLeft + dx, startTop + dy, b.w, b.h, size)
      writeDom(next.left, next.top)
    }
    const onUp = (ev: PointerEvent): void => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      setDragging(false)
      if (moved.current) {
        const dx = ev.clientX - startX
        const dy = ev.clientY - startY
        commit(clampTo(startLeft + dx, startTop + dy, b.w, b.h, size))
      } else {
        registerTap()
      }
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  const placeAt = (left: number, top: number): void => {
    const b = bounds()
    const clamped = b ? clampTo(left, top, b.w, b.h, size) : { left, top }
    writeDom(clamped.left, clamped.top)
  }

  return { pos, dragging, onPointerDown, placeAt, persistPos }
}
