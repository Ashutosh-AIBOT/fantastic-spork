import { useEffect, useMemo, useState } from 'react'
import type { Company } from '../../../../shared/company-contract'
import { cardsOfCompany, profilesOfCompany } from '../../../../shared/company-scope'
import { CARD_TYPES } from '../../../../shared/card-types'
import { profileKind } from '../../../../shared/contracts/profiles'
import { useDashboardStore } from '../../hooks/useDashboard'
import { useProfileStore } from '../../hooks/useProfiles'
import { useActiveCompanyId } from '../../lib/active-company'
import { useWorld } from '../../lib/world'

export interface WatchedCard { id: string; name: string; type: string; profile: string; state: string; newMessages: number; updatedAt: string | null }
export interface Watch { workspace: string; companyId: string | null; profiles: Array<{ id: string; name: string; kind: string }>; cards: WatchedCard[]; newMessages: number; syncing: number }

/** What the Observer of the chosen workspace watches: every profile and every card of that workspace, with the state the app holds for each. It only reads; it changes nothing. */
export function useWorkspaceWatch(): Watch {
  const companyId = useActiveCompanyId((s) => s.id)
  const profiles = useProfileStore((s) => s.profiles)
  const snapshot = useDashboardStore((s) => s.snapshot)
  const [companies, setCompanies] = useState<Company[]>([])
  const epoch = useWorld((s) => s.epoch)
  useEffect(() => { window.api?.company?.list?.().then(setCompanies).catch(() => undefined) }, [epoch])
  return useMemo(() => {
    const company = companies.find((c) => c.id === companyId) ?? companies[0] ?? null
    const mine = profilesOfCompany(company, companies, profiles)
    const named = new Map(profiles.map((p) => [p.id, p.customName || p.displayName]))
    const entries = (snapshot?.projects ?? []).filter((e) => cardsOfCompany(company, companies, [e.project]).length > 0)
    const cards: WatchedCard[] = entries.map((e) => ({ id: e.project.id, name: e.project.name || e.project.teamName || 'Card', type: CARD_TYPES.find((t) => t.id === (e.project.cardType ?? 'freelance'))?.label ?? 'Card', profile: named.get(e.project.profileId) ?? '—', state: e.syncState, newMessages: e.newMessageCount ?? 0, updatedAt: e.lastUpdatedAt }))
    return { workspace: company?.name ?? 'this workspace', companyId: company?.id ?? null, profiles: mine.map((p) => ({ id: p.id, name: p.customName || p.displayName, kind: profileKind(p) })), cards, newMessages: cards.reduce((n, c) => n + c.newMessages, 0), syncing: cards.filter((c) => c.state === 'syncing').length }
  }, [companies, companyId, profiles, snapshot])
}
