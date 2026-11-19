import React from 'react'
import { FactTable, SlotPage, TraceList, useSuiteTrace } from '../../../../../../components/kit'
import type { SuiteSlotPageProps } from './types'
import { REQUIRED_SLACK_SCOPES, WRITE_SLACK_SCOPES } from '../../main/api/slack-scopes'

/** Rail button "Current Tab Observability" for Slack: scopes in use and what was blocked in the last 15 minutes. */
export function SecurityPage({ projectId }: SuiteSlotPageProps): React.JSX.Element {
  const { events, error } = useSuiteTrace(projectId, 'slack')
  const blocked = events.filter((e) => e.outcome === 'denied')
  return (
    <SlotPage title="Slack Observability & Security" intro="Scopes the token needs and the actions that were blocked in the last 15 minutes.">
      <FactTable caption="Token scopes" rows={REQUIRED_SLACK_SCOPES.map((s) => ({ label: s, value: (WRITE_SLACK_SCOPES as readonly string[]).includes(s) ? 'Needed to send' : 'Needed to read' }))} />
      {error ? <p role="alert" className="slot-empty">{error}</p> : null}
      <TraceList events={blocked} empty="Nothing was blocked in the last 15 minutes." />
    </SlotPage>
  )
}
