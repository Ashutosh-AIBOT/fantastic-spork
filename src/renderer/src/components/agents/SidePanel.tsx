import React, { useState } from 'react'

const key = (id: string): string => `cosmic:cx-panel:${id}`
const readOpen = (id: string, fallback: boolean): boolean => { try { const v = localStorage.getItem(key(id)); return v === null ? fallback : v === '1' } catch { return fallback } }

/** One section of a sidebar that can be minimised to its title (and opened again); each remembers how you left it. */
export function SidePanel({ id, title, count, defaultOpen = true, children }: { id: string; title: string; count?: number | string; defaultOpen?: boolean; children: React.ReactNode }): React.JSX.Element {
  const [open, setOpen] = useState(() => readOpen(id, defaultOpen))
  const toggle = (): void => setOpen((v) => { try { localStorage.setItem(key(id), v ? '0' : '1') } catch { /* only a convenience */ } return !v })
  return (
    <section className="cx-panel" data-testid={`panel-${id}`}>
      <button type="button" className="cx-panel-h" aria-expanded={open} onClick={toggle}><span className="cx-chev" aria-hidden>{open ? '▾' : '▸'}</span><span className="cx-panel-t">{title}</span>{count !== undefined ? <small>{count}</small> : null}</button>
      {open ? <div className="cx-panel-b">{children}</div> : null}
    </section>
  )
}
