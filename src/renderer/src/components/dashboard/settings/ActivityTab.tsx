import React, { useMemo } from 'react'
import { ActivityPanel } from './ActivityPanel'
import type { BaseTabProps } from './settings-types'
import { useActivity } from './use-activity'

/** Activity: everything this card's agents did in the last 15 minutes, and how each call ended. */
export function ActivityTab({ project }: BaseTabProps): React.JSX.Element {
  const request = useMemo(() => ({ scope: 'card' as const, projectId: project.id }), [project.id])
  return (
    <ActivityPanel {...useActivity(request)} title="Activity"
      intro="The last 15 minutes of what this card's agents did. Older events are dropped automatically. Message text and keys are never shown." />
  )
}
