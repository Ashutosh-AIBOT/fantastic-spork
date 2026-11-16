import React, { useEffect } from 'react'
import { suiteRegistry } from '../../../shared/suites'
import { AgentWorkPanel } from '../components/agentwork'
import { useSuiteControlStore } from '../lib/suite-control-store'

type PanelProps = { projectId: string; projectName: string }

/**
 * Where a suite's own control panel plugs into the app: suite id -> panel component. A new suite that
 * offers a `panel` control adds one line here; chat platforms keep their existing control modal.
 */
const PANELS: Record<string, React.ComponentType<PanelProps>> = {
  agentwork: AgentWorkPanel
}

/** Shared modal shell for suite control panels: fixed sensible size, app colours, Esc and backdrop close. */
export function SuiteControlHost(): React.JSX.Element | null {
  const open = useSuiteControlStore((s) => s.open)
  const close = useSuiteControlStore((s) => s.close)

  const isOpen = open !== null
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      close()
      window.dispatchEvent(new CustomEvent('layout-bounds-change')) // the embed re-measures when it returns
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, close])

  const suite = open ? suiteRegistry.get(open.suiteId) : undefined
  const Panel = open ? PANELS[open.suiteId] : undefined
  if (!open || !suite || !Panel) return null

  const dismiss = (): void => {
    close()
    window.dispatchEvent(new CustomEvent('layout-bounds-change')) // the embed re-measures when it returns
  }
  return (
    <div className="suite-modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && dismiss()}>
      <div className="suite-modal" role="dialog" aria-modal="true" aria-label={`${suite.name} control`}>
        <header className="suite-modal-head">
          <span className="suite-modal-icon" aria-hidden="true">{suite.icon}</span>
          <h2>{suite.name} Control</h2>
          <span className="suite-modal-project">{open.projectName}</span>
          <button type="button" className="suite-modal-close" aria-label="Close" onClick={dismiss}>
            ✕
          </button>
        </header>
        <div className="suite-modal-body">
          <Panel projectId={open.projectId} projectName={open.projectName} />
        </div>
      </div>
    </div>
  )
}
