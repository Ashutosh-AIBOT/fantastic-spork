import React, { useEffect, useState } from 'react'
import type { Company } from '../../../../shared/company-contract'
import type { Profile } from '../../../../shared/types'
import { usePeople } from '../../lib/people'
import { AiKeyStep } from './AiKeyStep'
import { DoneStep } from './DoneStep'
import { IdentityStep } from './IdentityStep'
import { PlaceStep } from './PlaceStep'
import { ProfileStep, type ProfileMode } from './ProfileStep'
import { Rail } from './Rail'
import { useWelcomeStep } from './use-welcome'
import { WorkspaceStep } from './WorkspaceStep'

export interface WelcomePageProps {
  companies: readonly Company[]
  profiles: readonly Profile[]
  activeCompany: Company | null
  setActiveCompany: (c: Company) => void
  setCompanies: React.Dispatch<React.SetStateAction<Company[]>>
  handleCreateAndAuthProfile: (displayName: string, email: string, mode?: ProfileMode, forceReauth?: boolean) => Promise<void>
  loadProfiles: () => Promise<void>
  setToast?: (msg: string | null) => void
}

/** The full-page welcome for a new member: place, identity, working space, profile, AI key, ready. Shown only while a step is still open; each step is worked out from what exists. */
export function WelcomePage(p: WelcomePageProps): React.JSX.Element | null {
  const step = useWelcomeStep(p.companies, p.profiles)
  const person = usePeople((s) => s.people.find((x) => x.id === s.activeId)?.name)
  // A returning member must never see the working-space or profile step flash while their data is still loading: read it once first.
  const [settledFor, setSettledFor] = useState<string | null>(null)
  const { setCompanies, loadProfiles } = p
  useEffect(() => {
    if (step !== 'workspace' && step !== 'profile') return
    let live = true
    void Promise.all([window.api.company.list().then((cs) => { if (live && cs.length > 0) setCompanies(cs) }).catch(() => undefined), loadProfiles().catch(() => undefined)]).then(() => { if (live) setSettledFor(step) })
    return () => { live = false }
  }, [step, setCompanies, loadProfiles])
  if (step === 'finished') return null
  const waiting = (step === 'workspace' || step === 'profile') && settledFor !== step
  const workspace = p.activeCompany ?? p.companies[0] ?? null
  return (
    <div className="welcome-page" data-testid="welcome-page" role="dialog" aria-modal="true" aria-label="Welcome">
      <aside className="welcome-side"><div className="welcome-brand">Cosmic</div><Rail step={step} /></aside>
      <main className="welcome-main">
        {waiting ? <p className="welcome-lead" role="status">Loading…</p> : null}
        {step === 'place' ? <PlaceStep /> : null}
        {step === 'identity' ? <IdentityStep /> : null}
        {step === 'workspace' && !waiting ? <WorkspaceStep onCreated={(c) => { p.setCompanies((cs) => (cs.some((x) => x.id === c.id) ? cs : [...cs, c])); p.setActiveCompany(c); p.setToast?.(`Working Space "${c.name}" created!`) }} /> : null}
        {step === 'profile' && !waiting ? <ProfileStep workspace={workspace} create={async (d, e, m) => { await p.handleCreateAndAuthProfile(d, e, m); await p.loadProfiles() }} /> : null}
        {step === 'ai' ? <AiKeyStep /> : null}
        {step === 'done' ? <DoneStep workspace={workspace} person={person} /> : null}
      </main>
    </div>
  )
}
