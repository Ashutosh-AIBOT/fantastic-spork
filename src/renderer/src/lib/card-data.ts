import { useEffect, useMemo, useState } from 'react'
import type { Company } from '../../../shared/company-contract'
import { useDashboardStore } from '../hooks/useDashboard'
import { usePeople } from './people'
import { useWorld } from './world'

const EMPTY_ITEMS: never[] = []

/** Returns active, non-completed, non-removed user project cards (excluding smart_ai & domain_scraper). */
export function useActiveUserCards() {
  const entries = useDashboardStore((s) => s.snapshot?.projects ?? EMPTY_ITEMS)
  return useMemo(
    () =>
      entries
        .map((e) => e.project)
        .filter(
          (p) =>
            p.workflowStatus !== 'completed' &&
            p.workflowStatus !== 'removed' &&
            p.cardType !== 'smart_ai' &&
            p.cardType !== 'domain_scraper'
        ),
    [entries]
  )
}

/** Loads all companies and splits them into working spaces vs user companies. */
export function useCompaniesList(): {
  companies: Company[]
  workspaces: Company[]
  userCompanies: Company[]
} {
  const [companies, setCompanies] = useState<Company[]>([])
  const world = useWorld((s) => s.world)
  const epoch = useWorld((s) => s.epoch)
  const activePersonId = usePeople((s) => s.activeId)

  useEffect(() => {
    let cancelled = false
    void window.api?.company
      ?.list?.()
      .then((res) => {
        if (!cancelled && Array.isArray(res)) setCompanies(res)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [world, epoch, activePersonId])

  const workspaces = useMemo(() => companies.filter((c) => !c.id.startsWith('vp-mc-')), [companies])
  const userCompanies = useMemo(() => companies.filter((c) => c.id.startsWith('vp-mc-')), [companies])

  return { companies, workspaces, userCompanies }
}
