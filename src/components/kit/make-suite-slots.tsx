import React from 'react'
import { FactTable, type Fact } from './FactTable'
import { SlotPage } from './SlotPage'
import { TraceList } from './TraceList'
import { useSuiteTrace } from './use-suite-trace'

export interface SuiteSlotPageProps { suiteId: string; projectId?: string; onClose: () => void }

/** What a suite says about itself. The kit turns this into the five rail pages (all but the control page). */
export interface SuiteFacts {
  suiteId: string
  name: string
  apis: { intro: string; caption: string; rows: readonly Fact[] }
  storage: readonly Fact[]
  /** Permissions the suite checks before it acts, one row each. */
  permissions: readonly Fact[]
  /** What the agent may do here and the rules it follows. */
  actions: readonly Fact[]
  rules: readonly Fact[]
}

/** The five rail pages of a suite built from its facts: APIs, Storage, Security, Agent prompt, Agent working. */
export function makeSuiteSlots(f: SuiteFacts): Record<'apis' | 'storage' | 'security' | 'agentPrompt' | 'agentWorking', React.ComponentType<SuiteSlotPageProps>> {
  const Apis = (): React.JSX.Element => (
    <SlotPage title={`${f.name} APIs & Endpoints`} intro={f.apis.intro}><FactTable caption={f.apis.caption} rows={f.apis.rows} /></SlotPage>
  )
  const Storage = (): React.JSX.Element => (
    <SlotPage title={`${f.name} Caches & Storage`} intro={`What the ${f.name} suite keeps for this card. Keys and tokens are never shown.`}>
      <FactTable caption="Kept data" rows={f.storage} />
    </SlotPage>
  )
  const Security = ({ projectId }: SuiteSlotPageProps): React.JSX.Element => {
    const { events, error } = useSuiteTrace(projectId, f.suiteId)
    return (
      <SlotPage title={`${f.name} Observability & Security`} intro="Permissions checked before every action and the calls that were blocked in the last 15 minutes.">
        <FactTable caption="Permissions" rows={f.permissions} />
        {error ? <p role="alert" className="slot-empty">{error}</p> : null}
        <TraceList events={events.filter((e) => e.outcome === 'denied')} empty="Nothing was blocked in the last 15 minutes." />
      </SlotPage>
    )
  }
  const AgentPrompt = (): React.JSX.Element => (
    <SlotPage title={`${f.name} Agent`} intro={`The agent acts on ${f.name} only through these actions, and only where they are allowed.`}>
      <FactTable caption="Actions" rows={f.actions} />
      <FactTable caption="Rules" rows={f.rules} />
    </SlotPage>
  )
  const AgentWorking = ({ projectId }: SuiteSlotPageProps): React.JSX.Element => {
    const { events, loading, error } = useSuiteTrace(projectId, f.suiteId)
    return (
      <SlotPage title={`${f.name} Agent Working`} intro={`Every call the agent made on ${f.name} in the last 15 minutes, newest first.`}>
        {error ? <p role="alert" className="slot-empty">{error}</p> : null}
        {loading && events.length === 0 ? <p role="status" className="slot-empty">Loading…</p> : <TraceList events={events} empty={`The agent has not used ${f.name} in the last 15 minutes.`} />}
      </SlotPage>
    )
  }
  return { apis: Apis, storage: Storage, security: Security, agentPrompt: AgentPrompt, agentWorking: AgentWorking }
}
