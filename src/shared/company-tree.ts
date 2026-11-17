import type { Company } from './company-contract'
import { CARD_TYPES } from './card-types'
import type { DashboardProject, ProjectCardType } from './dashboard-contract'
import type { Profile } from './types'
import { profileKind, type ProfileKind } from './contracts/profiles/kind'

export interface TreeCard { id: string; name: string; clientName?: string }
export interface TreeSection { typeId: ProjectCardType; label: string; cards: TreeCard[] }
export interface TreeProfile { id: string; name: string; kind: ProfileKind; readOnly: boolean; sections: TreeSection[]; cardCount: number }
export interface CompanyTree { companyId: string; companyName: string; profiles: TreeProfile[]; totalCards: number }

const GLOBAL_PROFILE_ID = 'global-account-profile'
/** Id of the entry that holds cards whose profile is missing. */
export const OTHER_CARDS_ID = '_other-cards'
const norm = (s: string | undefined): string => (s ?? '').trim().toLowerCase()

export interface TreeInput {
  company: Company
  /** All companies, so an older profile or card without a company can be placed in the first one. */
  companies: readonly Company[]
  profiles: readonly Profile[]
  projects: readonly DashboardProject[]
  query?: string
}

/**
 * The company picker's data: company -> profiles -> cards grouped by card type.
 * Older profiles and cards without a company belong to the first company. The Observer is listed read-only with no cards.
 * A search keeps a profile when its own name matches (all its cards) or when some card or type matches.
 */
export function buildCompanyTree(input: TreeInput): CompanyTree {
  const first = input.companies[0]?.id
  const inCompany = (companyId: string | undefined): boolean => (companyId ?? first) === input.company.id
  const q = norm(input.query)
  const profiles: TreeProfile[] = []
  for (const p of input.profiles) {
    if (p.id === GLOBAL_PROFILE_ID || !inCompany(p.companyId)) continue
    const kind = profileKind(p)
    const name = p.customName || p.displayName
    const own = input.projects.filter((x) => x.profileId === p.id && inCompany(x.companyId))
    const profileHit = q !== '' && norm(name).includes(q)
    const sections: TreeSection[] = []
    for (const t of CARD_TYPES) {
      const typeHit = q !== '' && norm(t.label).includes(q)
      const cards = own
        .filter((x) => (x.cardType ?? 'freelance') === t.id)
        .filter((x) => q === '' || profileHit || typeHit || norm(x.name).includes(q) || norm(x.clientName).includes(q))
        .map((x) => ({ id: x.id, name: x.name || x.teamName || 'Project', ...(x.clientName ? { clientName: x.clientName } : {}) }))
      if (cards.length > 0) sections.push({ typeId: t.id, label: t.label, cards })
    }
    const readOnly = kind === 'observer'
    if (q !== '' && !profileHit && sections.length === 0) continue
    const shown = readOnly ? [] : sections
    profiles.push({ id: p.id, name, kind, readOnly, sections: shown, cardCount: shown.reduce((n, s) => n + s.cards.length, 0) })
  }
  // Cards whose profile is not in the list (deleted or not loaded) must stay reachable.
  const known = new Set(input.profiles.map((p) => p.id))
  const lost = input.projects.filter((x) => !known.has(x.profileId) && inCompany(x.companyId))
  const lostSections: TreeSection[] = []
  for (const t of CARD_TYPES) {
    const cards = lost
      .filter((x) => (x.cardType ?? 'freelance') === t.id)
      .filter((x) => q === '' || norm(x.name).includes(q) || norm(x.clientName).includes(q) || norm(t.label).includes(q))
      .map((x) => ({ id: x.id, name: x.name || x.teamName || 'Project', ...(x.clientName ? { clientName: x.clientName } : {}) }))
    if (cards.length > 0) lostSections.push({ typeId: t.id, label: t.label, cards })
  }
  if (lostSections.length > 0) profiles.push({ id: OTHER_CARDS_ID, name: 'Other cards', kind: 'independent', readOnly: false, sections: lostSections, cardCount: lostSections.reduce((n, s) => n + s.cards.length, 0) })
  return { companyId: input.company.id, companyName: input.company.name, profiles, totalCards: profiles.reduce((n, p) => n + p.cardCount, 0) }
}
