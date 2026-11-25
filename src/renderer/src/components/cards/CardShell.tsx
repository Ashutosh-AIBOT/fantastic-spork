import React from 'react'
import { BASE_CARD_LEVELS, type CardLevelId } from '../../../../shared/card-levels'
import type { AgentScope } from '../../../../shared/contracts/collections'
import { ScopeAgentChat } from '../agents'

interface CardXomniViewProps {
  testId: string
  level?: CardLevelId
  scope?: AgentScope
  id: string
  title: string
  hint: string
  suggestions: string[]
}

/** Shared Xomni chat container used across all L1–L12 card families. */
export function CardXomniView({ testId, level, scope, id, title, hint, suggestions }: CardXomniViewProps): React.JSX.Element {
  const resolvedScope: AgentScope = scope ?? (level ? BASE_CARD_LEVELS[level].agentScope : 'planet')
  return (
    <div data-testid={testId} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', padding: 20 }}>
      <ScopeAgentChat scope={resolvedScope} id={id} title={title} hint={hint} suggestions={suggestions} />
    </div>
  )
}
