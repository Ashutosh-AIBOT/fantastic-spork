import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'

const ITEMS = '[role="menuitem"]:not(:disabled), [role="menuitemradio"]:not(:disabled)'

/**
 * The open / close state every top-bar dropdown shares: a click outside or Escape closes it (focus goes back to the button), and Arrow Up / Down / Home / End move between the choices.
 * Written once here so all dropdowns behave the same.
 */
export function useDropdown(): { open: boolean; setOpen: (open: boolean) => void; toggle: () => void; close: () => void; ref: RefObject<HTMLDivElement | null> } {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  const toggle = useCallback(() => setOpen((o) => !o), [])
  useEffect(() => {
    if (!open) return undefined
    const outside = (e: MouseEvent): void => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const keys = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') { setOpen(false); ref.current?.querySelector<HTMLElement>('button')?.focus(); return }
      if (e.target instanceof HTMLInputElement) return // typing in a search box keeps the arrows for the text
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
      const items = [...(ref.current?.querySelectorAll<HTMLElement>(ITEMS) ?? [])]
      if (items.length === 0) return
      e.preventDefault()
      const at = items.indexOf(document.activeElement as HTMLElement)
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : e.key === 'ArrowDown' ? (at + 1) % items.length : (at <= 0 ? items.length - 1 : at - 1)
      items[next]?.focus()
    }
    document.addEventListener('mousedown', outside)
    document.addEventListener('keydown', keys)
    return () => { document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', keys) }
  }, [open])
  return { open, setOpen, toggle, close, ref }
}
