import React from 'react'
import { FactTable, SlotPage } from '../../../../../../components/kit'
import { SLACK_STORAGE_FACTS } from './slack-facts'

/** Rail button "All Caches & Storage" for Slack: what the suite keeps. */
export function StoragePage(): React.JSX.Element {
  return (
    <SlotPage title="Slack Caches & Storage" intro="What the Slack suite keeps for this card. Keys and tokens are never shown.">
      <FactTable rows={SLACK_STORAGE_FACTS} caption="Kept data" />
    </SlotPage>
  )
}
