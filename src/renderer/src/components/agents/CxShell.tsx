import React, { useCallback, useEffect, useRef, useState } from 'react'
import { AgentStyles } from './AgentStyles'

const KEY = 'cosmic:cx-layout'
const LIMITS = { left: [200, 440], right: [260, 600] } as const
interface Layout { l: number; r: number; lo: boolean; ro: boolean }
const DEFAULT: Layout = { l: 268, r: 340, lo: true, ro: true }
const read = (): Layout => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Layout> | null; return { ...DEFAULT, ...(v ?? {}) } } catch { return DEFAULT } }
const clamp = (v: number, [lo, hi]: readonly [number, number]): number => Math.max(lo, Math.min(hi, Math.round(v)))

/** The widths of the two sidebars and whether each is minimised, kept between visits. */
function useLayout(): [Layout, (p: Partial<Layout>) => void] {
  const [layout, setLayout] = useState<Layout>(read)
  const set = useCallback((p: Partial<Layout>) => setLayout((cur) => { const next = { ...cur, ...p }; try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* the layout is only a convenience */ } return next }), [])
  return [layout, set]
}

function Grip({ side, value, onChange }: { side: 'left' | 'right'; value: number; onChange: (v: number) => void }): React.JSX.Element {
  const drag = useRef<{ x: number; v: number } | null>(null); const lim = LIMITS[side]
  const sign = side === 'left' ? 1 : -1
  useEffect(() => {
    const move = (e: PointerEvent): void => { if (drag.current) onChange(clamp(drag.current.v + sign * (e.clientX - drag.current.x), lim)) }
    const up = (): void => { drag.current = null; document.body.style.userSelect = '' }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
  }, [onChange, sign, lim])
  return <div className={`cx-grip ${side}`} role="separator" aria-orientation="vertical" aria-label={`Resize the ${side} sidebar`} aria-valuenow={value} aria-valuemin={lim[0]} aria-valuemax={lim[1]} tabIndex={0} data-testid={`grip-${side}`}
    onPointerDown={(e) => { drag.current = { x: e.clientX, v: value }; document.body.style.userSelect = 'none'; e.preventDefault() }}
    onKeyDown={(e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); onChange(clamp(value + (e.key === 'ArrowRight' ? 1 : -1) * sign * 16, lim)) } }}
    onDoubleClick={() => onChange(side === 'left' ? DEFAULT.l : DEFAULT.r)} />
}

/** The three-part screen of the agent pages, laid out like Claude: a sidebar (agents and earlier chats) on the left, the conversation in the middle with the box at the bottom, and a sidebar on the right (which agents answered, what each sent, the references). Both sidebars can be dragged wider or narrower (double-click resets), or minimised to a thin strip; the sizes are remembered. */
export function CxShell({ top, label, testId, left, title, actions, children, right, rightOpen }: { top: number; label: string; testId: string; left: React.ReactNode; title: React.ReactNode; actions: React.ReactNode; children: React.ReactNode; right: React.ReactNode; rightOpen: boolean }): React.JSX.Element {
  const [lay, set] = useLayout()
  const style = { top, '--cx-l': `${lay.lo ? lay.l : 44}px`, '--cx-r': `${lay.ro ? lay.r : 44}px` } as React.CSSProperties
  return (
    <div className="info-page pa-root cx" role="dialog" aria-modal="true" aria-label={label} data-testid={testId} style={style}>
      <AgentStyles />
      <aside className={`cx-left${lay.lo ? '' : ' collapsed'}`} aria-label="Agents and chats" data-testid="cx-left">
        <button type="button" className="cx-toggle" data-testid="toggle-left" aria-label={lay.lo ? 'Minimise the left sidebar' : 'Open the left sidebar'} title={lay.lo ? 'Minimise' : 'Open'} onClick={() => set({ lo: !lay.lo })}>{lay.lo ? '‹' : '›'}</button>
        <div className="cx-side-in">{left}</div>
      </aside>
      {lay.lo ? <Grip side="left" value={lay.l} onChange={(v) => set({ l: v })} /> : null}
      <section className="cx-main">
        <header className="cx-head"><div className="cx-title">{title}</div><div className="cx-actions">{actions}</div></header>
        <div className="cx-body">{children}</div>
      </section>
      {lay.ro ? <Grip side="right" value={lay.r} onChange={(v) => set({ r: v })} /> : null}
      <aside className={`cx-right${rightOpen ? ' open' : ''}${lay.ro ? '' : ' collapsed'}`} aria-label="Agents that answered" data-testid="cx-right">
        <button type="button" className="cx-toggle right" data-testid="toggle-right" aria-label={lay.ro ? 'Minimise the right sidebar' : 'Open the right sidebar'} title={lay.ro ? 'Minimise' : 'Open'} onClick={() => set({ ro: !lay.ro })}>{lay.ro ? '›' : '‹'}</button>
        <div className="cx-side-in">{right}</div>
      </aside>
    </div>
  )
}
