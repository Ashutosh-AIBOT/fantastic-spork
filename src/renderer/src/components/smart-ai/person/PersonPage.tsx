import React from 'react'
import { pageOf } from '../../../../../shared/person-pages'
import { CardTypePage } from './CardTypePage'
import { ProfileCardsHubPage } from './ProfileCardsHubPage'
import { CheckIn } from './CheckIn'
import { ComputerSecurityPage } from './ComputerSecurityPage'
import { ComputerStoragePage } from './ComputerStoragePage'
import { MalwareScannerPage } from './MalwareScannerPage'
import { DockerSandboxPage } from './DockerSandboxPage'
import { WorkshopSyncPage } from './WorkshopSyncPage'
import { BackupCleanupPage } from './BackupCleanupPage'
import { AgentApprovalsPage } from './AgentApprovalsPage'
import { AgentAccessPage } from './AgentAccessPage'
import { ProtectedItemsPage } from './ProtectedItemsPage'
import { DataVaultPage } from './DataVaultPage'
import { ComputerOverviewPage } from './ComputerOverviewPage'
import { ToolkitPage } from './ToolkitPage'
import { CardActivityPage } from './CardActivityPage'
import { Dashboard } from './Dashboard'
import { Fields } from './Fields'
import { More } from './More'
import { Targets } from './Targets'
import { TriesLog } from './TriesLog'
import { WayProjectCards } from './WayProjectCards'
import { muted } from './ui'
import { usePerson } from './use-person-data'

function PersonDetailPage({ personId, page, go }: { personId: string; page: string; go: (page: string) => void }): React.JSX.Element {
  const p = usePerson(personId)
  const def = pageOf(page)
  if (!def) return <p style={{ color: muted }}>This page does not exist.</p>
  return (
    <div data-testid="person-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 18 }}>
      <header><h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(24px, 3vw, 34px)', fontWeight: 800 }}>{def.icon} {def.title}</h1><p style={{ margin: '4px 0 0', color: muted }}>{def.blurb}</p></header>
      {def.type === 'dashboard' ? <Dashboard personId={personId} values={p.values} entries={p.entries} go={go} />
        : def.type === 'more' ? <><WayProjectCards personId={personId} wayId={def.id} /><More personId={personId} values={p.values} /></>
        : def.type === 'targets' ? <Targets personId={personId} entries={p.entries} values={p.values} />
        : def.type === 'tries' ? <TriesLog personId={personId} entries={p.entries} />
        : def.type === 'checkin' ? <CheckIn personId={personId} entries={p.entries} />
        : <>{def.type === 'way' ? <WayProjectCards personId={personId} wayId={def.id} /> : null}<Fields personId={personId} page={def} values={p.values} />{def.type === 'way' ? <TriesLog personId={personId} entries={p.entries} way={def.id} /> : null}</>}
    </div>
  )
}

/** One page of a person's old Home (About me, Home, School, a way to earn, Money, Targets, Tries, Check-in, or the person Dashboard), now a page of the person's Smart AI card. The same pages and the same saved answers as before. */
export function PersonPage({ personId, profileId, page, go }: { personId: string; profileId?: string; page: string; go: (page: string) => void }): React.JSX.Element {
  if (page === 'computer-overview') return <ComputerOverviewPage go={go} />
  if (page === 'computer-storage') return <ComputerStoragePage />
  if (page === 'computer-toolkit') return <ToolkitPage />
  if (page === 'computer-security') return <ComputerSecurityPage />
  if (page === 'malware-scanner') return <MalwareScannerPage />
  if (page === 'docker-sandbox') return <DockerSandboxPage />
  if (page === 'workshop-sync') return <WorkshopSyncPage />
  if (page === 'backup-cleanup') return <BackupCleanupPage />
  if (page === 'agent-approvals') return <AgentApprovalsPage />
  if (page === 'agent-access') return <AgentAccessPage personId={personId} />
  if (page === 'card-activity') return <CardActivityPage />
  if (page === 'protected-items') return <ProtectedItemsPage />
  if (page === 'data-vault') return <DataVaultPage />
  if (page === 'profile-cards-hub') return <ProfileCardsHubPage personId={personId} profileId={profileId} />
  if (page.startsWith('cardtype:')) {
    return <CardTypePage personId={personId} profileId={profileId} cardTypeId={page.slice('cardtype:'.length)} />
  }
  return <PersonDetailPage personId={personId} page={page} go={go} />
}
