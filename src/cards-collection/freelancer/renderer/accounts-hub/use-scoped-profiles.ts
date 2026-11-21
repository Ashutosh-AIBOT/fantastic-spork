import { useMemo } from 'react'
import type { Company } from '../../../../shared/company-contract'
import { profilesOfCompany } from '../../../../shared/company-scope'
import { useObservatory } from '../../../../renderer/src/lib/cosmos'
import { useProfileStore } from '../../../../renderer/src/hooks/useProfiles'

/** The profiles of the working space the hub is opened in (all of them when no space is given), and whether this is the system world, whose profiles and cards are made by the system (nothing to add). */
export function useScopedProfiles(company?: Company | null, companies?: Company[]) {
  const all = useProfileStore((s) => s.profiles)
  const system = useObservatory((s) => s.view) === 'system'
  const profiles = useMemo(() => (companies ? profilesOfCompany(company ?? null, companies, all) : all), [all, company, companies])
  return { profiles, system }
}
