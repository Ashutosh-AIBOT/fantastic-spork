import React from 'react'
import { pageOf } from '../../../../../shared/person-pages'
import { PageHeader } from '../../common/PageHeader'
import { BriefcaseIcon, ChartIcon, ClockIcon, CompassIcon, DashboardIcon, SparkIcon, UserIcon } from '../../common/ShellIcons'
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
import { MyGoalsPage } from './MyGoalsPage'
import { Targets } from './Targets'
import { TriesLog } from './TriesLog'
import { WayProjectCards } from './WayProjectCards'
import { usePerson } from './use-person-data'

function personPageIcon(type: string): React.JSX.Element {
  if (type === 'dashboard') return <DashboardIcon size={20} />
  if (type === 'targets' || type === 'tries') return <ChartIcon size={20} />
  if (type === 'checkin') return <ClockIcon size={20} />
  if (type === 'way') return <BriefcaseIcon size={20} />
  if (type === 'more') return <SparkIcon size={20} />
  return <UserIcon size={20} />
}

function PersonDetailPage({ personId, profileId, page, go }: { personId: string; profileId?: string; page: string; go: (page: string) => void }): React.JSX.Element {
  const p = usePerson(personId)
  const def = pageOf(page)
  if (!def) return <p className="u-muted">This page does not exist.</p>
  return (
    <div data-testid="person-page" className="s-549cf686">
      <PageHeader icon={personPageIcon(def.type) ?? <CompassIcon size={20} />} title={def.title} subtitle={def.blurb} titleTestId="page-title" />
      {def.type === 'dashboard' ? <Dashboard personId={personId} values={p.values} entries={p.entries} go={go} />
        : def.type === 'my-goals' ? <MyGoalsPage personId={personId} values={p.values} entries={p.entries} go={go} />
        : def.type === 'more' ? <><WayProjectCards personId={personId} profileId={profileId} wayId={def.id} /><More personId={personId} values={p.values} /></>
        : def.type === 'targets' ? <Targets personId={personId} entries={p.entries} values={p.values} />
        : def.type === 'tries' ? <TriesLog personId={personId} entries={p.entries} />
        : def.type === 'checkin' ? <CheckIn personId={personId} entries={p.entries} />
        : <>{def.type === 'way' ? <WayProjectCards personId={personId} profileId={profileId} wayId={def.id} /> : null}<Fields personId={personId} page={def} values={p.values} />{def.type === 'way' ? <TriesLog personId={personId} entries={p.entries} way={def.id} /> : null}</>}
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
  return <PersonDetailPage personId={personId} profileId={profileId} page={page} go={go} />
}
