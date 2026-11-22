import React from 'react'
import { AgentStyles } from './AgentStyles'

/** The three-part screen of the agent pages, laid out like Claude: a sidebar (agents and earlier chats) on the left, the conversation in the middle with the box at the bottom, and a sidebar on the right (which agents answered, what each sent, the references). */
export function CxShell({ top, label, testId, left, title, actions, children, right, rightOpen }: { top: number; label: string; testId: string; left: React.ReactNode; title: React.ReactNode; actions: React.ReactNode; children: React.ReactNode; right: React.ReactNode; rightOpen: boolean }): React.JSX.Element {
  return (
    <div className="info-page pa-root cx" role="dialog" aria-modal="true" aria-label={label} data-testid={testId} style={{ top }}>
      <AgentStyles />
      <aside className="cx-left" aria-label="Agents and chats">{left}</aside>
      <section className="cx-main">
        <header className="cx-head"><div className="cx-title">{title}</div><div className="cx-actions">{actions}</div></header>
        <div className="cx-body">{children}</div>
      </section>
      <aside className={`cx-right${rightOpen ? ' open' : ''}`} aria-label="Agents that answered" data-testid="cx-right">{right}</aside>
    </div>
  )
}
