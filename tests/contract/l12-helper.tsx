import React from 'react'
import type { DashboardProject, ProjectCardType } from '../../src/shared/dashboard-contract'
import { DashboardPage, buildCardSummary, buildCardView } from '../../src/cards-collection/freelancer/renderer'

export function renderL12Card(id: string, name: string, cardType: ProjectCardType): React.JSX.Element {
  const project: DashboardProject = {
    id, name, clientName: name, profileId: 'p1', teamId: 't1', teamName: 'Team',
    appId: 'slack', tokenSource: 'oauth', sourcePreference: 'browser_only',
    sources: [], monitors: [], powers: {}, cardType, createdAt: '2026-01-01T00:00:00.000Z'
  }
  const snapshot = {
    project,
    metrics: { totalMessages: 0, unreadCount: 0, urgentCount: 0, actionNeededCount: 0, activeChannels: 0, daily: [] },
    effectiveDates: { startDate: undefined, endDate: undefined },
    summary: 'Ready',
    mood: { state: 'neutral', signal: '' },
    todos: [],
    files: [],
    meetings: [],
    deadlines: [],
    syncState: 'idle',
    lastUpdatedAt: '2026-01-01T00:00:00.000Z',
    channels: [],
    messages: [],
    attention: [],
    commitments: [],
    blockers: [],
    decisions: [],
    highlights: [],
    milestones: [],
    requirements: [],
    deliverables: [],
    activity: [],
    insight: null
  } as never
  const view = buildCardView(snapshot)
  const summary = buildCardSummary(snapshot)
  return (
    <DashboardPage
      view={view}
      summary={summary}
      project={project}
      snapshot={snapshot}
      syncing={false}
      onSync={() => undefined}
      onOpenSettings={() => undefined}
      onSelect={() => undefined}
    />
  )
}
