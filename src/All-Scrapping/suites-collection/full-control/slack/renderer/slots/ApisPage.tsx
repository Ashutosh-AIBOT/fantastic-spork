import React from 'react'
import { FactTable, SlotPage } from '../../../../../../components/kit'
import { SLACK_API_FACTS } from './slack-facts'

/** Rail button "All APIs & Endpoints" for Slack: the calls the suite makes. */
export function ApisPage(): React.JSX.Element {
  return (
    <SlotPage title="Slack APIs & Endpoints" intro="Every call goes to https://slack.com/api with a time limit. A failure is shown with Slack's own reason.">
      <FactTable rows={SLACK_API_FACTS} caption="Web API methods" />
    </SlotPage>
  )
}
