import React from 'react'

/** P13: the LOGS row of an L12 project card (its own log, the same page every card has). */
export function CardLogsTabRow({ active, onClick }: { active: boolean; onClick: () => void }): React.JSX.Element {
  return (
    <button type="button" data-testid="l12-row-logs" className={`basic-project-tab-btn${active ? ' is-active' : ''}`} onClick={onClick}>
      <span style={{ fontSize: '13px', lineHeight: 1 }} aria-hidden>📜</span>
      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Card logs</span>
    </button>
  )
}
