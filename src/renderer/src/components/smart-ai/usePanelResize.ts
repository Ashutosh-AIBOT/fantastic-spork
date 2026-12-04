import { useCallback, useState } from 'react'

const WIDTHS_KEY = 'cosmic:smart-ai-widths'
const clamp = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, n))

function readWidths(): { left: number; right: number } {
  try {
    const raw = JSON.parse(localStorage.getItem(WIDTHS_KEY) ?? '{}') as { left?: number; right?: number }
    return {
      left: typeof raw.left === 'number' ? clamp(raw.left, 180, 420) : 250,
      right: typeof raw.right === 'number' ? clamp(raw.right, 280, 560) : 350
    }
  } catch {
    return { left: 250, right: 350 }
  }
}

/** Drag-resize state for left and right sidebars, persisted in localStorage. */
export function usePanelResize(): {
  leftW: number
  rightW: number
  startLeftDrag: (e: React.PointerEvent) => void
  startRightDrag: (e: React.PointerEvent) => void
} {
  const [widths, setWidths] = useState(readWidths)

  const beginDrag = useCallback((side: 'left' | 'right', e: React.PointerEvent): void => {
    e.preventDefault()
    const startX = e.clientX
    const startW = side === 'left' ? widths.left : widths.right
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'

    const onMove = (ev: PointerEvent): void => {
      const dx = ev.clientX - startX
      setWidths((cur) => {
        const next = side === 'left'
          ? { ...cur, left: clamp(startW + dx, 180, 420) }
          : { ...cur, right: clamp(startW - dx, 280, 560) }
        try { localStorage.setItem(WIDTHS_KEY, JSON.stringify(next)) } catch { /* ignore */ }
        return next
      })
    }
    const onUp = (): void => {
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }, [widths.left, widths.right])

  return {
    leftW: widths.left,
    rightW: widths.right,
    startLeftDrag: (e) => beginDrag('left', e),
    startRightDrag: (e) => beginDrag('right', e)
  }
}
