import { useRef, useState } from 'react'

const KEY = 'cosmic:mascot-size'
export const MASCOT_MIN_SIZE = 32
export const MASCOT_MAX_SIZE = 220
const DEFAULT_SIZE = 44

const readSize = (): number => {
  try { const n = Number(localStorage.getItem(KEY)); return Number.isFinite(n) && n >= MASCOT_MIN_SIZE && n <= MASCOT_MAX_SIZE ? n : DEFAULT_SIZE } catch { return DEFAULT_SIZE }
}

export interface UseMascotSize { size: number; setSize: (n: number) => void; isFull: boolean; toggleFullScreen: () => void }

/** The mascot's own on-screen size, chosen from the triple-click edit panel and remembered. "Full screen" smartly fills most of the card's own area, not the whole monitor, and remembers the size you had before so one more click returns you to it. */
export function useMascotSize(containerRef: React.RefObject<HTMLElement | null>): UseMascotSize {
  const [size, setSizeState] = useState(() => readSize())
  const [isFull, setIsFull] = useState(false)
  const beforeFull = useRef(size)

  const setSize = (n: number): void => {
    const clamped = Math.min(MASCOT_MAX_SIZE, Math.max(MASCOT_MIN_SIZE, Math.round(n)))
    setIsFull(false)
    setSizeState(clamped)
    try { localStorage.setItem(KEY, String(clamped)) } catch { /* convenience */ }
  }

  const toggleFullScreen = (): void => {
    if (isFull) { setIsFull(false); setSizeState(beforeFull.current); return }
    const c = containerRef.current?.parentElement
    const cap = c ? Math.max(MASCOT_MIN_SIZE, Math.round(Math.min(c.clientWidth, c.clientHeight) * 0.45)) : MASCOT_MAX_SIZE
    beforeFull.current = size
    setIsFull(true)
    setSizeState(Math.min(cap, 380))
  }

  return { size, setSize, isFull, toggleFullScreen }
}
