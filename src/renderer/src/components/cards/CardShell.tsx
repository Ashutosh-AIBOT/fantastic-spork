import React from 'react'
import { ScopeAgentChat } from '../agents'

interface CardXomniViewProps {
  testId: string
  scope: 'planet' | 'workspace'
  id: string
  title: string
  hint: string
  suggestions: string[]
}

/** Shared Xomni chat container used across all top-level card families. */
export function CardXomniView({ testId, scope, id, title, hint, suggestions }: CardXomniViewProps): React.JSX.Element {
  return (
    <div data-testid={testId} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', padding: 20 }}>
      <ScopeAgentChat scope={scope} id={id} title={title} hint={hint} suggestions={suggestions} />
    </div>
  )
}
