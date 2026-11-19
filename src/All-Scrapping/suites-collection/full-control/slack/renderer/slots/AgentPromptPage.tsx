import React from 'react'
import { FactTable, SlotPage } from '../../../../../../components/kit'
import { SLACK_INTENT_PERMISSION } from '../../shared/permissions'
import { AgentKeyPanel } from '../AgentKeyPanel'
import type { SuiteSlotPageProps } from './types'

const INTENT_TEXT = { send_message: 'Send a message to a channel', read_channel: 'Read a channel', list_channels: 'List the channels' } as const

/** Rail button "Agent prompt" for Slack: what the agent may do here, the rules it follows and which key it uses. */
export function AgentPromptPage({ projectId }: SuiteSlotPageProps): React.JSX.Element {
  const tools = Object.entries(SLACK_INTENT_PERMISSION).map(([intent, permission]) => ({
    label: intent, value: INTENT_TEXT[intent as keyof typeof INTENT_TEXT], note: `Permission: ${permission}`
  }))
  return (
    <SlotPage title="Slack Agent" intro="The agent acts on Slack only through these actions, and only where the channel allows it.">
      <FactTable rows={tools} caption="Actions" />
      <FactTable caption="Rules" rows={[
        { label: 'Read', value: 'Only channels where Agent read is on' },
        { label: 'Send', value: 'Only channels where Agent write is on, after a permission check' },
        { label: 'Result', value: 'A failed send is shown as failed with Slack\'s reason' }
      ]} />
      {projectId ? <AgentKeyPanel projectId={projectId} tabId="slack" tabLabel="Slack" /> : null}
    </SlotPage>
  )
}
