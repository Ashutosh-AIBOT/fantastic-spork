import React, { useRef } from 'react'
import type { SplitViewMode } from '../hooks/useDashboard'

/**
 * The Split button for a website tab with its own agent, like the Slack tab: `normal` shows the site, `split` the site and the agent side by side
 * (the line between them can be dragged), `agent` the agent alone. Without an agent only the site is shown.
 */
export function SuiteSplit({ mode, ratio, onRatio, embed, agent }: { mode: SplitViewMode; ratio: number; onRatio: (r: number) => void; embed: React.ReactNode; agent: React.ReactNode }): React.JSX.Element {
  const box = useRef<HTMLDivElement>(null)
  const drag = (e: React.PointerEvent): void => {
    e.preventDefault()
    const move = (ev: PointerEvent): void => { const r = box.current?.getBoundingClientRect(); if (r && r.width > 0) onRatio(Math.max(25, Math.min(75, Math.round(((ev.clientX - r.left) / r.width) * 100)))) }
    const up = (): void => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up)
  }
  const fill: React.CSSProperties = { display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0, height: '100%', position: 'relative', overflow: 'hidden' }
  if (!agent || mode === 'normal') return <div style={{ ...fill, flex: '1 1 0%', width: '100%' }}>{embed}</div>
  if (mode === 'agent') return <div style={{ ...fill, flex: '1 1 0%', width: '100%' }}><div style={{ display: 'none' }}>{embed}</div><div style={{ ...fill, flex: '1 1 0%' }} data-testid="suite-agent-only">{agent}</div></div>
  return (
    <div ref={box} style={{ display: 'flex', flex: '1 1 0%', minHeight: 0, width: '100%' }} data-testid="suite-split">
      <div style={{ ...fill, width: `${ratio}%` }}>{embed}</div>
      <div role="separator" aria-orientation="vertical" onPointerDown={drag} style={{ width: 6, cursor: 'col-resize', background: 'var(--border)', flex: 'none' }} />
      <div style={{ ...fill, flex: '1 1 0%' }}>{agent}</div>
    </div>
  )
}
