import { useEffect, useLayoutEffect, useState, type RefObject } from 'react'
import { NAV_SIZES, type NavSize } from './nav-pin'

/**
 * The size the top bar's dropdowns really get: the one chosen with the pin, made smaller step by step (full, then fitted, then small icons) while they do not fit in the bar, and
 * back up when the window grows. So at any window width the dropdowns are arranged without overlapping or hiding each other.
 */
export function useAutoNavSize(chosen: NavSize, group: RefObject<HTMLElement | null>): NavSize {
  const [shrink, setShrink] = useState(0); const top = NAV_SIZES.indexOf(chosen)
  useEffect(() => { setShrink(0) }, [chosen])
  useLayoutEffect(() => { const el = group.current; if (el && shrink < top && el.scrollWidth > el.clientWidth + 1) setShrink((s) => s + 1) })
  useEffect(() => {
    const el = group.current?.parentElement; if (!el || typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(() => setShrink(0)); ro.observe(el); return () => ro.disconnect()
  }, [group])
  return NAV_SIZES[Math.max(0, top - shrink)]!
}
