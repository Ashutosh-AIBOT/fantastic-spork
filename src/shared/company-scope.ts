import type { Company } from './company-contract'
import type { Profile } from './types'

/** Older profiles and cards have no company; they belong to the first company. With no companies at all nothing is filtered. */
const belongs = (companyId: string | undefined, company: Company | null, companies: readonly Company[]): boolean => {
  if (!company) return true
  return (companyId ?? companies[0]?.id ?? company.id) === company.id
}

export const profilesOfCompany = <P extends Pick<Profile, 'companyId'>>(company: Company | null, companies: readonly Company[], profiles: readonly P[]): P[] =>
  profiles.filter((p) => belongs(p.companyId, company, companies))

export const cardsOfCompany = <C extends { companyId?: string }>(company: Company | null, companies: readonly Company[], cards: readonly C[]): C[] =>
  cards.filter((c) => belongs(c.companyId, company, companies))
export { cardLabel } from './card-label'
