import React, { useEffect, useMemo, useState } from 'react'
import type { Company } from '../../../shared/company-contract'
import { ActivityPanel } from './settings/ActivityPanel'
import { useActivity } from './settings/use-activity'

/** Global Settings > Agent Activity: what the agents of one company did in the last 15 minutes, across all its cards. */
export function GlobalActivity(): React.JSX.Element {
  const [companies, setCompanies] = useState<Company[] | null>(null)
  const [companyId, setCompanyId] = useState('')
  const [loadError, setLoadError] = useState<string | null>(null)
  useEffect(() => {
    window.api.company.list().then((list) => { setCompanies(list); setCompanyId((cur) => cur || list[0]?.id || '') })
      .catch((e) => setLoadError(e instanceof Error ? e.message : String(e)))
  }, [])
  const request = useMemo(() => (companyId ? { scope: 'global' as const, companyId } : null), [companyId])
  const state = useActivity(request)
  const picker = companies && companies.length > 1 ? (
    <label className="activity-company">Working Space <select value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
      {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
    </select></label>
  ) : null
  return (
    <>
      {loadError ? <p role="alert" className="powers-error">{loadError}</p> : null}
      {companies && companies.length === 0 ? <p className="powers-empty">Create a working space to see its agent activity here.</p> : null}
      {companies && companies.length === 0 ? null : (
        <ActivityPanel {...state} loading={state.loading || companies === null || request === null} title="Agent Activity" extra={picker}
          intro="The last 15 minutes of what the agents of this working space did, across all its cards. Each working space is separate; message text and keys are never shown." />
      )}
    </>
  )
}
