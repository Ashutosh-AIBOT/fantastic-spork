import React from 'react'
import { SlotPage, TraceList, useSuiteTrace } from '../../../../../../components/kit'
import type { SuiteSlotPageProps } from './types'

/** Rail button "Agent working" for Slack: what the agent did on Slack in the last 15 minutes. */
export function AgentWorkingPage({ projectId }: SuiteSlotPageProps): React.JSX.Element {
  const { events, loading, error } = useSuiteTrace(projectId, 'slack')
  return (
    <SlotPage title="Slack Agent Working" intro="Every call the agent made on Slack in the last 15 minutes, newest first.">
      {error ? <p role="alert" className="slot-empty">{error}</p> : null}
      {loading && events.length === 0 ? <p role="status" className="slot-empty">Loading…</p> : <TraceList events={events} empty="The agent has not used Slack in the last 15 minutes." />}
    </SlotPage>
  )
}
