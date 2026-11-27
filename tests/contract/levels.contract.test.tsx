// @vitest-environment jsdom
import React from 'react'
import { describe } from 'vitest'
import type { DashboardProject } from '../../src/shared/dashboard-contract'
import { CosmosCardContent, CosmosCardRows } from '../../src/renderer/src/components/cosmos-card'
import { PlanetCardContent, PlanetCardRows } from '../../src/renderer/src/components/planet-card'
import { PlaceCardContent, PlaceCardRows } from '../../src/renderer/src/components/place-card'
import { IdentityCardContent, IdentityCardRows } from '../../src/renderer/src/components/identity-card'
import { WorkspaceCardContent, WorkspaceCardRows } from '../../src/renderer/src/components/workspace-card'
import { ProfileCardContent, ProfileCardRows } from '../../src/renderer/src/components/profile-card'
import { SmartAiContent } from '../../src/renderer/src/components/smart-ai/SmartAiContent'
import { SmartAiRows } from '../../src/renderer/src/components/smart-ai/SmartAiRows'
import { describeCardContract, type CardContractSubject } from './card-contract'
import { renderL12Card } from './l12-helper'
import { ProjectCardRows } from '../../src/renderer/src/components/project-card'

const L11_PROJECT: DashboardProject = {
  id: 'vp-ashutosh-card-profilehome', name: 'Profile Home', clientName: 'Profile Home',
  profileId: 'p1', teamId: 't1', teamName: 'Team', appId: 'slack', tokenSource: 'oauth',
  sourcePreference: 'browser_only', sources: [], monitors: [], powers: {}, cardType: 'smart_ai',
  createdAt: '2026-01-01T00:00:00.000Z'
}

const L12_PROJECT: DashboardProject = {
  ...L11_PROJECT, id: 'vp-ashutosh-card-freelance-1', name: 'Freelance Card', cardType: 'freelance'
}

const SUBJECTS: CardContractSubject[] = [
  { level: 'L1', cardId: 'L1:the-void', view: { specialKind: 'cosmos', cosmosLevel: 'void' }, label: 'The Void', render: () => <CosmosCardContent overrideLevel="void" />, renderTabs: () => <CosmosCardRows /> },
  { level: 'L2', cardId: 'L2:void-01', view: { specialKind: 'cosmos', cosmosLevel: 'void_instance', voidId: 'void-01', voidName: 'Void 01' }, label: 'Void 01', render: () => <CosmosCardContent overrideLevel="void_instance" />, renderTabs: () => <CosmosCardRows /> },
  { level: 'L3', cardId: 'L3:milky-way', view: { specialKind: 'cosmos', cosmosLevel: 'galaxy', path: { galaxy: 'milky-way' } }, label: 'Milky Way', render: () => <CosmosCardContent overrideLevel="galaxy" />, renderTabs: () => <CosmosCardRows /> },
  { level: 'L4', cardId: 'L4:orion-spur', view: { specialKind: 'cosmos', cosmosLevel: 'arm', path: { arm: 'orion-spur' } }, label: 'Orion Spur', render: () => <CosmosCardContent overrideLevel="arm" />, renderTabs: () => <CosmosCardRows /> },
  { level: 'L5', cardId: 'L5:solar-system', view: { specialKind: 'cosmos', cosmosLevel: 'system', path: { system: 'solar-system' } }, label: 'Solar System', render: () => <CosmosCardContent overrideLevel="system" />, renderTabs: () => <CosmosCardRows /> },
  { level: 'L6', cardId: 'L6:earth', view: { specialKind: 'planet', path: { planet: 'earth' } }, label: 'Earth', render: () => <PlanetCardContent overridePlanetId="earth" />, renderTabs: () => <PlanetCardRows /> },
  { level: 'L7', cardId: 'L7:home', view: { specialKind: 'place', placeId: 'home' }, label: 'Place', render: () => <PlaceCardContent overridePlaceId="home" />, renderTabs: () => <PlaceCardRows /> },
  { level: 'L8', cardId: 'L8:ashutosh', view: { specialKind: 'identity', personId: 'ashutosh' }, label: 'Identity', render: () => <IdentityCardContent />, renderTabs: () => <IdentityCardRows /> },
  { level: 'L9', cardId: 'L9:ws-1', view: { specialKind: 'workspace', companyId: 'ws-1' }, label: 'Workspace', render: () => <WorkspaceCardContent activeCompany={null} />, renderTabs: () => <WorkspaceCardRows /> },
  { level: 'L10', cardId: 'L10:prof-1', view: { specialKind: 'profile', profileId: 'prof-1' }, label: 'Profile', render: () => <ProfileCardContent activeProfile={null} />, renderTabs: () => <ProfileCardRows /> },
  { level: 'L11', cardId: L11_PROJECT.id, view: { specialKind: null, selectedCardId: L11_PROJECT.id, isProfileHome: true }, label: 'Profile Home', render: () => <SmartAiContent project={L11_PROJECT} openGroup="dash" />, renderTabs: () => <SmartAiRows projectId={L11_PROJECT.id} selected={true} active="dashboard" onSelect={() => undefined} /> },
  {
    level: 'L12',
    cardId: L12_PROJECT.id,
    view: { specialKind: null, selectedCardId: L12_PROJECT.id },
    label: 'Project Card',
    render: () => renderL12Card(L12_PROJECT.id, L12_PROJECT.name, 'freelance'),
    renderTabs: () => <ProjectCardRows projectId={L12_PROJECT.id} selected active="dashboard" onSelect={() => undefined} scope={[]} />
  }
]

describe('Card Contract Kit — All 12 Levels (L1–L12)', () => {
  for (const s of SUBJECTS) describeCardContract(s)
})
