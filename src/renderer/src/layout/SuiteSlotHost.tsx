import React from 'react'
import { suiteRegistry } from '../../../shared/suites'
import { surfaceSlot, useSuiteSlotUi } from '../lib/suite-slots'
import { ModalShell } from './ModalShell'

const TITLES = { controlPage: 'Control', apis: 'APIs & Endpoints', storage: 'Caches & Storage', security: 'Observability & Security', agentPrompt: 'Agent Prompt', agentWorking: 'Agent Working' } as const

/** Shows the page a suite supplied for the rail button that was clicked. Mount once in the app. */
export function SuiteSlotHost(): React.JSX.Element | null {
  const { open, hide } = useSuiteSlotUi()
  const Page = open ? surfaceSlot(open.suiteId, open.slot) : undefined
  if (!open || !Page) return null
  const name = suiteRegistry.get(open.suiteId)?.name ?? open.suiteId
  return (
    <ModalShell title={TITLES[open.slot]} icon="🧩" subtitle={name} label={`${name} ${TITLES[open.slot]}`} onClose={hide}>
      <Page suiteId={open.suiteId} projectId={open.projectId} onClose={hide} />
    </ModalShell>
  )
}
