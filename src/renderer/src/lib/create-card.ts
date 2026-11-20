import type { DashboardProject, ProjectCardType } from '../../../shared/dashboard-contract'
import { buildCardProject } from '../../../shared/create-card'
import type { Profile } from '../../../shared/types'
import { useDashboardStore } from '../hooks/useDashboard'
import { useCountryPick } from './country-pick'
import { useDomainPick } from './domain-pick'

/** Creates a card (of the chosen built type) named by the person in the given profile, remembers its optional domain and starts its first sync. Returns the new card. Used by the create-card window and the welcome page. */
export async function createCard(input: { name: string; profile: Profile; domain: number | null; country?: string | null; cardType?: ProjectCardType }): Promise<DashboardProject> {
  const dash = useDashboardStore.getState()
  const card = buildCardProject({ name: input.name, profile: input.profile, cardType: input.cardType })
  await dash.upsertProject(card)
  if (input.domain !== null) useDomainPick.getState().pick(card.id, input.domain)
  if (input.country) useCountryPick.getState().pick(card.id, input.country)
  void dash.syncNow(card.id)
  return card
}
